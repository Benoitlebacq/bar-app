import { useEffect } from "react";
import { Routes, Route, Link } from "react-router-dom";
import { useHelloStore } from "./store";

function Home() {
  const { message, setMessage } = useHelloStore();

  useEffect(() => {
    fetch("/api/hello")
      .then((r) => r.json())
      .then((d) => setMessage(d.message))
      .catch(() => setMessage("Erreur de connexion à l'API"));
  }, [setMessage]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-amber-50 text-gray-800">
      <h1 className="text-5xl font-bold mb-4">🍺 Bar App</h1>
      <p className="text-2xl">{message || "Chargement..."}</p>
      <Link to="/about" className="mt-6 text-amber-700 underline">
        À propos
      </Link>
    </div>
  );
}

function About() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-amber-50">
      <h2 className="text-3xl font-bold">À propos</h2>
      <Link to="/" className="mt-4 text-amber-700 underline">
        Retour
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<About />} />
    </Routes>
  );
}
