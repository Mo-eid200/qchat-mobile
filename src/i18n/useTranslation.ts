import { useLanguage } from "../context/LanguageContext";
import { getT } from "./index";

export function useTranslation() {
  const { language } = useLanguage();
  return { t: getT(language), language };
}