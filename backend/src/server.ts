import express from "express";
import cors from "cors";
import { router } from "./routes.js";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => res.json({ status: "ok", service: "LOS backend" }));
app.use("/api", router);

const PORT = Number(process.env.PORT) || 4000;
app.listen(PORT, () => {
  console.log(`🏦  LOS backend running on http://localhost:${PORT}`);
});
