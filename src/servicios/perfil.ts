import { invoke } from "@tauri-apps/api/core";
import type { Marca, Perfil } from "../modelos/perfil";

export const obtenerPerfil = () => invoke<Perfil | null>("obtener_perfil");

export const guardarPerfil = (perfil: Perfil) => invoke<void>("guardar_perfil", { perfil });

export const obtenerMarcas = () => invoke<Marca[]>("obtener_marcas");
