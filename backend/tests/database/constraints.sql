BEGIN;

DO $$
DECLARE
    owner_id uuid := gen_random_uuid();
    site_a uuid := gen_random_uuid();
    site_b uuid := gen_random_uuid();
    tracking_id uuid := gen_random_uuid();
    session_id uuid := gen_random_uuid();
    client_session_id uuid := gen_random_uuid();
    client_event_id uuid := gen_random_uuid();
BEGIN

    -- Create a temporary test user.
    INSERT INTO "AspNetUsers" (
        "Id",
        "CreatedAt",
        "EmailConfirmed",
        "PhoneNumberConfirmed",
        "TwoFactorEnabled",
        "LockoutEnabled",
        "AccessFailedCount"
    )
    VALUES (
        owner_id,
        now(),
        false,
        false,
        false,
        false,
        0
    );

    -- Create two websites.
    INSERT INTO "Sites" (
        "Id", "OwnerId", "Name", "Domain",
        "PublicTrackingId", "IsActive", "CreatedAt"
    )
    VALUES
        (
            site_a, owner_id, 'Test Site A',
            'site-a.test', tracking_id, true, now()
        ),
        (
            site_b, owner_id, 'Test Site B',
            'site-b.test', gen_random_uuid(), true, now()
        );

    -- Create a valid session.
    INSERT INTO "Sessions" (
        "Id", "SiteId", "ClientSessionId",
        "StartedAt", "LastSeenAt"
    )
    VALUES (
        session_id, site_a, client_session_id,
        now(), now()
    );

    -- Create a valid analytics event.
    INSERT INTO "Events" (
        "Id", "ClientEventId", "SiteId", "SessionId",
        "EventType", "Path", "OccurredAt", "ReceivedAt"
    )
    VALUES (
        gen_random_uuid(), client_event_id,
        site_a, session_id,
        'pageview', '/', now(), now()
    );

    RAISE NOTICE 'PASS: Valid records accepted';

    -- Test 1: Duplicate website domain.
    BEGIN
        INSERT INTO "Sites" (
            "Id", "OwnerId", "Name", "Domain",
            "PublicTrackingId", "IsActive", "CreatedAt"
        )
        VALUES (
            gen_random_uuid(), owner_id, 'Duplicate Site',
            'site-a.test', gen_random_uuid(), true, now()
        );

        RAISE EXCEPTION 'FAIL: Duplicate domain accepted';

    EXCEPTION WHEN unique_violation THEN
        RAISE NOTICE 'PASS: Duplicate domain rejected';
    END;

    -- Test 2: Duplicate tracking identifier.
    BEGIN
        INSERT INTO "Sites" (
            "Id", "OwnerId", "Name", "Domain",
            "PublicTrackingId", "IsActive", "CreatedAt"
        )
        VALUES (
            gen_random_uuid(), owner_id, 'Duplicate Tracking ID',
            'site-c.test', tracking_id, true, now()
        );

        RAISE EXCEPTION 'FAIL: Duplicate tracking ID accepted';

    EXCEPTION WHEN unique_violation THEN
        RAISE NOTICE 'PASS: Duplicate tracking ID rejected';
    END;

    -- Test 3: Invalid session timestamps.
    BEGIN
        INSERT INTO "Sessions" (
            "Id", "SiteId", "ClientSessionId",
            "StartedAt", "LastSeenAt"
        )
        VALUES (
            gen_random_uuid(), site_a, gen_random_uuid(),
            now(), now() - interval '10 minutes'
        );

        RAISE EXCEPTION 'FAIL: Invalid session accepted';

    EXCEPTION WHEN check_violation THEN
        RAISE NOTICE 'PASS: Invalid session timestamps rejected';
    END;

    -- Test 4: Duplicate analytics event.
    BEGIN
        INSERT INTO "Events" (
            "Id", "ClientEventId", "SiteId", "SessionId",
            "EventType", "Path", "OccurredAt", "ReceivedAt"
        )
        VALUES (
            gen_random_uuid(), client_event_id,
            site_a, session_id,
            'pageview', '/', now(), now()
        );

        RAISE EXCEPTION 'FAIL: Duplicate event accepted';

    EXCEPTION WHEN unique_violation THEN
        RAISE NOTICE 'PASS: Duplicate event rejected';
    END;

    -- Test 5: Unsupported event type.
    BEGIN
        INSERT INTO "Events" (
            "Id", "ClientEventId", "SiteId", "SessionId",
            "EventType", "Path", "OccurredAt", "ReceivedAt"
        )
        VALUES (
            gen_random_uuid(), gen_random_uuid(),
            site_a, session_id,
            'invalid_type', '/', now(), now()
        );

        RAISE EXCEPTION 'FAIL: Invalid event type accepted';

    EXCEPTION WHEN check_violation THEN
        RAISE NOTICE 'PASS: Invalid event type rejected';
    END;

    -- Test 6: Cross-website session reference.
    BEGIN
        INSERT INTO "Events" (
            "Id", "ClientEventId", "SiteId", "SessionId",
            "EventType", "Path", "OccurredAt", "ReceivedAt"
        )
        VALUES (
            gen_random_uuid(), gen_random_uuid(),
            site_b, session_id,
            'pageview', '/', now(), now()
        );

        RAISE EXCEPTION 'FAIL: Cross-website event accepted';

    EXCEPTION WHEN foreign_key_violation THEN
        RAISE NOTICE 'PASS: Cross-website event rejected';
    END;

    -- Test 7: Custom event without a name.
    BEGIN
        INSERT INTO "Events" (
            "Id", "ClientEventId", "SiteId", "SessionId",
            "EventType", "Path", "OccurredAt", "ReceivedAt"
        )
        VALUES (
            gen_random_uuid(), gen_random_uuid(),
            site_a, session_id,
            'custom', '/', now(), now()
        );

        RAISE EXCEPTION 'FAIL: Unnamed custom event accepted';

    EXCEPTION WHEN check_violation THEN
        RAISE NOTICE 'PASS: Unnamed custom event rejected';
    END;

END $$;

ROLLBACK;
