import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";

import AppShell from "./pages/AppShell";
import DrawPage from "./pages/DrawPage";
import ReadingPage from "./pages/ReadingPage";
import RecordsPage from "./pages/RecordsPage";
import ResultPage from "./pages/ResultPage";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<DrawPage />} />
          <Route path="/draw" element={<DrawPage />} />
          <Route path="/reading" element={<ReadingPage />} />
          <Route path="/records" element={<RecordsPage />} />
          <Route path="/result" element={<ResultPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
);
