export function observeNavigation(
    onNavigate: () => void
): void {
    let lastPath = window.location.pathname;

    function checkNavigation(): void {
        const currentPath = window.location.pathname;

        if (currentPath === lastPath) {
            return;
        }

        lastPath = currentPath;

        try {
            onNavigate();
        } catch {
            // Analytics must not interrupt navigation.
        }
    }

    const history = window.history;

    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;

    history.pushState = function (
        this: History,
        ...args: Parameters<History["pushState"]>
    ): void {
        originalPushState.apply(this, args);

        checkNavigation();
    };

    history.replaceState = function (
        this: History,
        ...args: Parameters<History["replaceState"]>
    ): void {
        originalReplaceState.apply(this, args);

        checkNavigation();
    };

    window.addEventListener(
        "popstate",
        checkNavigation
    );
}
