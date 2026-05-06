import express, { Request, Response } from "express";
import path from "path";
import "./db/init";

const app = express();
const PORT = 3001;

app.use(express.json());

// Hello World API
app.get("/api/hello", (_req: Request, res: Response) => {
  res.json({ message: "Hello World 🍺" });
});

// Servir le build React en production
const clientDist = path.join(__dirname, "..", "..", "client", "dist");
app.use(express.static(clientDist));

app.get("*", (_req: Request, res: Response) => {
  res.sendFile(path.join(clientDist, "index.html"));
});

app.listen(PORT, () => {
  console.log(`[server] Bar App lancée sur http://localhost:${PORT}`);
});
