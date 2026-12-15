package app.shell;

import java.net.URI;

/** What may be opened because a push said so: a path on the shell's own server, nothing else. */
final class ServerOrigin {
    private ServerOrigin() {}

    /**
     * The path (with its query) a push's `url` stands for, or null when it points anywhere but the server the shell loads.
     * A relative path ("/mobile/app/cars") is taken as it is; an absolute address only when its scheme, host and port are the server's.
     */
    static String pathOf(String raw, String origin) {
        if (raw == null || raw.isEmpty() || raw.length() > 2048) return null;
        try {
            if (raw.startsWith("/")) {
                // "//host" and "/\host" are addresses on another host, not paths.
                if (raw.startsWith("//") || raw.startsWith("/\\")) return null;
                return clean(URI.create(raw));
            }
            URI uri = URI.create(raw);
            URI server = URI.create(origin);
            if (uri.getScheme() == null || uri.getHost() == null) return null;
            if (!uri.getScheme().equalsIgnoreCase(server.getScheme())) return null;
            if (!uri.getHost().equalsIgnoreCase(server.getHost())) return null;
            if (port(uri) != port(server)) return null;
            return clean(uri);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private static String clean(URI uri) {
        String path = uri.getRawPath() == null || uri.getRawPath().isEmpty() ? "/" : uri.getRawPath();
        return uri.getRawQuery() == null ? path : path + "?" + uri.getRawQuery();
    }

    private static int port(URI uri) {
        if (uri.getPort() != -1) return uri.getPort();
        return "https".equalsIgnoreCase(uri.getScheme()) ? 443 : 80;
    }
}
