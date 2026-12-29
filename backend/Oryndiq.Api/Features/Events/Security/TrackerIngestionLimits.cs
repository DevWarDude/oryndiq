using System.Net;
using System.Net.Sockets;
using System.Threading.RateLimiting;

namespace Oryndiq.Api.Features.Events.Security;

public sealed class TrackerIngestionLimits : IDisposable
{
    private readonly PartitionedRateLimiter<Guid> _siteLimiter;
    private readonly ConcurrencyLimiter _concurrencyLimiter;

    public TrackerIngestionLimits(
        int sitePermitLimit = 600,
        int concurrentLimit = 16)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(
            sitePermitLimit);

        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(
            concurrentLimit);

        _siteLimiter =
            PartitionedRateLimiter.Create<Guid, Guid>(siteId =>
                RateLimitPartition.GetFixedWindowLimiter(
                    siteId,
                    _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = sitePermitLimit,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0,
                        AutoReplenishment = true
                    }));

        _concurrencyLimiter = new ConcurrencyLimiter(
            new ConcurrencyLimiterOptions
            {
                PermitLimit = concurrentLimit,
                QueueLimit = 0,
                QueueProcessingOrder =
                    QueueProcessingOrder.OldestFirst
            });
    }

    public RateLimitLease TryEnter()
    {
        return _concurrencyLimiter.AttemptAcquire(1);
    }

    // Null means the website has available capacity.
    public int? ChargeSite(Guid siteId)
    {
        using var lease = _siteLimiter.AttemptAcquire(siteId);

        if (lease.IsAcquired)
        {
            return null;
        }

        if (lease.TryGetMetadata(
                MetadataName.RetryAfter,
                out var retryAfter))
        {
            return Math.Max(
                1,
                (int)Math.Ceiling(retryAfter.TotalSeconds));
        }

        return 60;
    }

    public static string ClientPartition(IPAddress? address)
    {
        if (address is null)
        {
            return "unknown";
        }

        if (address.IsIPv4MappedToIPv6)
        {
            address = address.MapToIPv4();
        }

        if (address.AddressFamily == AddressFamily.InterNetworkV6)
        {
            var bytes = address.GetAddressBytes();

            // Group IPv6 clients by their /64 network.
            Array.Clear(bytes, 8, 8);

            return $"{new IPAddress(bytes)}/64";
        }

        return address.ToString();
    }

    public void Dispose()
    {
        _siteLimiter.Dispose();
        _concurrencyLimiter.Dispose();
    }
}
