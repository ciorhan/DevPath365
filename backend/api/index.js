import { getApp } from "../src/server.js";

export default async function handler(req, res) {
  const app = await getApp();

  await new Promise((resolve, reject) => {
    res.on("finish", resolve);
    res.on("error", reject);
    app.server.emit("request", req, res);
  });
}
