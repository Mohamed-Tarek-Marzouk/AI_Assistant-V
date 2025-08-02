// This file must be in the public folder.

// Give the service worker access to Firebase Messaging.
// Note that you can only use Firebase Messaging here, other Firebase services
// are not available in the service worker.
try {
    self.importScripts('https://www.gstatic.com/firebasejs/10.12.3/firebase-app-compat.js');
    self.importScripts('https://www.gstatic.com/firebasejs/10.12.3/firebase-messaging-compat.js');
} catch (e) {
    console.error('Failed to import Firebase scripts in service worker.', e);
}

// Initialize the Firebase app in the service worker with the config passed in the URL
const urlParams = new URLSearchParams(location.search);
const firebaseConfig = {
    apiKey: urlParams.get('apiKey'),
    authDomain: urlParams.get('authDomain'),
    projectId: urlParams.get('projectId'),
    storageBucket: urlParams.get('storageBucket'),
    messagingSenderId: urlParams.get('messagingSenderId'),
    appId: urlParams.get('appId'),
    measurementId: urlParams.get('measurementId'),
};

if (firebaseConfig.apiKey && firebase.apps.length === 0) {
    firebase.initializeApp(firebaseConfig);

    if (firebase.messaging.isSupported()) {
        const messaging = firebase.messaging();

        // If you would like to customize notifications that are received in the
        // background (Web app is closed or not in browser tab) then you should
        // implement this optional method.
        messaging.onBackgroundMessage((payload) => {
            console.log('[sw.js] Received background message ', payload);
            
            const notificationTitle = payload.notification.title;
            const notificationOptions = {
                body: payload.notification.body,
                icon: payload.notification.icon || '/icons/icon-192x192.png'
            };

            self.registration.showNotification(notificationTitle, notificationOptions);
        });
    }
} else if (!firebaseConfig.apiKey) {
    console.error("Firebase config not found in service worker. Notifications will not work in the background.");
}
