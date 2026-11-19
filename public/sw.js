self.addEventListener("push", (event) => {
  console.log("FRESHVEG PUSH EVENT RECEIVED!");

  let data = {
    title: "FreshVeg New Order",
    body: "You have received a new order!",
  };

  if (event.data) {
    try {
      data = { ...data, ...JSON.parse(event.data.text()) };
    } catch {
      data.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      requireInteraction: true,
    })
    .then(() => {
      console.log("NOTIFICATION SHOWN SUCCESSFULLY!");
    })
    .catch((error) => {
      console.error("NOTIFICATION DISPLAY ERROR:", error);
    })
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const url = new URL(
    event.notification.data?.url || "/",
    self.location.origin
  ).href;

  event.waitUntil(clients.openWindow(url));
});
