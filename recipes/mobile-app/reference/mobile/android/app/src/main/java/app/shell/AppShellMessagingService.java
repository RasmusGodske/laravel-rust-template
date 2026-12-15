package app.shell;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

/**
 * Receives pushes while the app is open and hands them to the page (the plugin's `pushReceived`). While the app is closed or
 * in the background Firebase shows a notification message by itself, and a tap opens MainActivity (the `url` extra).
 * Never started in a build without Firebase's file.
 */
public class AppShellMessagingService extends FirebaseMessagingService {
    @Override
    public void onMessageReceived(RemoteMessage message) {
        RemoteMessage.Notification notification = message.getNotification();
        String title = notification != null ? notification.getTitle() : message.getData().get("title");
        String body = notification != null ? notification.getBody() : message.getData().get("body");
        AppShellPlugin.deliverReceived(title, body, message.getData().get("url"), message.getData());
    }

    @Override
    public void onNewToken(String token) {
        // The page asks for the token (getPushToken) every time it starts, so a rotated one reaches the server then.
    }
}
