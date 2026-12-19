export function createOrderStore(name, profiles) {
  let connection;
  function database() {
    if (!connection) connection = new Promise((resolve, reject) => {
      const request = indexedDB.open(name, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        const makers = db.createObjectStore("makers", { keyPath: "id" });
        for (const profile of profiles) makers.add(profile);
        db.createObjectStore("orders", { keyPath: "id" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).catch(error => { connection = undefined; throw error; });
    return connection;
  }

  async function readAll(store) {
    const db = await database();
    return new Promise((resolve, reject) => {
      const request = db.transaction(store).objectStore(store).getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function saveOrder(order) {
    const db = await database();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("orders", "readwrite");
      tx.objectStore("orders").add(order);
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error);
    });
  }
  return { readAll, saveOrder };
}
