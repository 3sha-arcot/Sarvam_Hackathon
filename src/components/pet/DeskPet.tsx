"use client";
import { LocaleFrame } from "../Locale";
import { Pet } from "./Pet";
import s from "./pet.module.css";

export const DeskPet = () => (
  <LocaleFrame><main className={s.desk}><h1 className="sr-only">Pakku</h1><Pet desk roams /></main></LocaleFrame>
);
