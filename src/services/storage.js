// 存储层 — Chrome Storage API + IndexedDB

//=== Chrome Storage (配置) ===
export const storage = {
  async get(keys) {
    return chrome.storage.sync.get(keys);
  },
  async set(obj) {
    return chrome.storage.sync.set(obj);
  },
  async getSettings() {
    const defaults = {
      apiProvider: "deepseek",
      apiKey: "",
      apiBaseUrl: "https://api.deepseek.com/v1",
      chatModel: "deepseek-chat",
      embeddingModel: "deepseek-chat",
      theme: "auto",
    };
    const saved = await this.get(defaults);
    return { ...defaults, ...saved };
  },
  async saveSettings(settings) {
    return this.set(settings);
  },
};

//=== IndexedDB (知识库) ===
const DB_NAME = "GovAgentDB";
const DB_VERSION = 1;

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains("knowledge")) {
        const store = db.createObjectStore("knowledge", { keyPath: "id" });
        store.createIndex("fileName", "fileName", { unique: false });
      }
      if (!db.objectStoreNames.contains("history")) {
        db.createObjectStore("history", { keyPath: "id", autoIncrement: true });
      }
    };
  });
}

export const knowledgeDB = {
  async addChunks(chunks) {
    const db = await openDB();
    const tx = db.transaction("knowledge", "readwrite");
    const store = tx.objectStore("knowledge");
    for (const chunk of chunks) {
      store.put(chunk);
    }
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async getAllChunks() {
    const db = await openDB();
    const tx = db.transaction("knowledge", "readonly");
    const store = tx.objectStore("knowledge");
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  async getChunksByFile(fileName) {
    const db = await openDB();
    const tx = db.transaction("knowledge", "readonly");
    const store = tx.objectStore("knowledge");
    const index = store.index("fileName");
    return new Promise((resolve, reject) => {
      const request = index.getAll(fileName);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  async getFileNames() {
    const db = await openDB();
    const tx = db.transaction("knowledge", "readonly");
    const store = tx.objectStore("knowledge");
    const index = store.index("fileName");
    return new Promise((resolve, reject) => {
      const request = index.getAllKeys();
      request.onsuccess = () => resolve([...new Set(request.result)]);
      request.onerror = () => reject(request.error);
    });
  },

  async deleteFile(fileName) {
    const db = await openDB();
    const tx = db.transaction("knowledge", "readwrite");
    const store = tx.objectStore("knowledge");
    const index = store.index("fileName");
    const keys = await new Promise((resolve, reject) => {
      const req = index.getAllKeys();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    for (const key of keys) {
      store.delete(key);
    }
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async clearAll() {
    const db = await openDB();
    const tx = db.transaction("knowledge", "readwrite");
    tx.objectStore("knowledge").clear();
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },
};

//=== 对话历史 ===
export const historyDB = {
  async add(message) {
    const db = await openDB();
    const tx = db.transaction("history", "readwrite");
    tx.objectStore("history").add({
      ...message,
      timestamp: Date.now(),
    });
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async getRecent(limit = 20) {
    const db = await openDB();
    const tx = db.transaction("history", "readonly");
    const store = tx.objectStore("history");
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => {
        const all = request.result;
        resolve(all.sort((a, b) => b.timestamp - a.timestamp).slice(0, limit));
      };
      request.onerror = () => reject(request.error);
    });
  },

  async clear() {
    const db = await openDB();
    const tx = db.transaction("history", "readwrite");
    tx.objectStore("history").clear();
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },
};
