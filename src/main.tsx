import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import './index.css'
import Cliente from './cliente/Cliente'
import Estudio from './estudio/Estudio'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/estudio/*" element={<Estudio />} />
        <Route path="*" element={<Cliente />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
