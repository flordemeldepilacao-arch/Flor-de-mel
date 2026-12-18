import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import './index.css'
import Cliente from './cliente/Cliente'
import Estudio from './estudio/Estudio'
import Inicio from './cliente/Inicio'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/estudio/*" element={<Estudio />} />
        <Route path="/agendar" element={<Cliente />} />
        <Route path="*" element={<Inicio />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
