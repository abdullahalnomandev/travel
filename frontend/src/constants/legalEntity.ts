import {
  IconBuildingBank,
  IconCertificate,
  IconId,
  IconMail,
  IconMapPin,
} from "@tabler/icons-react";
import { FOOTER_COMPANY, FOOTER_DAY_TOUR_LICENSE } from "@/config/site-brand";

/**
 * Nordova Travel legal identity — reused by privacy copy, footer contact fallbacks,
 * and booking-related disclosures. Contact fields fall back to public site settings when empty.
 */
export const LEGAL_ENTITY = {
  legalName: FOOTER_COMPANY.legalName,
  kennitala: FOOTER_COMPANY.kennitala,
  registeredOffice:
    process.env.NEXT_PUBLIC_LEGAL_ADDRESS?.trim() ||
    "Registered in Iceland — confirm registered address before publish",
  email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || "",
  phone: process.env.NEXT_PUBLIC_SUPPORT_PHONE?.trim() || "",
  website: "https://nordova.is",
  dayTourLicense: FOOTER_DAY_TOUR_LICENSE.badgeAlt,
};

export const LEGAL_FACTS = [
  { icon: IconBuildingBank, label: "Legal Name", value: LEGAL_ENTITY.legalName },
  { icon: IconId, label: "Kennitala (Kt.)", value: LEGAL_ENTITY.kennitala },
  { icon: IconMapPin, label: "Registered Office", value: LEGAL_ENTITY.registeredOffice },
  { icon: IconCertificate, label: "Day tour licence", value: LEGAL_ENTITY.dayTourLicense },
  { icon: IconMail, label: "Contact email", value: LEGAL_ENTITY.email || "See Contact page / site settings" },
];
