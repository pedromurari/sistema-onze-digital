import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { instalarRecargaDeChunkVelho } from "./lib/chunk-velho";

instalarRecargaDeChunkVelho();

createRoot(document.getElementById("root")!).render(<App />);
