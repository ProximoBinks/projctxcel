import type { Metadata } from "next";
import HomeClient from "./HomeClient";
import { JsonLd } from "../components/JsonLd";
import { SITE_URL } from "../lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

// The programs on the homepage cards, as Service markup tied to the
// organisation in the root layout. Names and descriptions match the cards and
// program pages; there are no prices because pricing is by enquiry.
const services = [
  {
    path: "/programs/accelerate",
    name: "Year 4–10 Acceleration",
    description:
      "One-on-one tutoring for Year 4–10 students that builds strong foundations across core subjects.",
    audience: "Year 4–10 students and parents",
  },
  {
    path: "/programs/sace",
    name: "SACE Program",
    description:
      "One-on-one tutoring for Year 11–12 students across SACE subjects, focused on maximising ATAR results.",
    audience: "Year 11–12 students and parents",
  },
  {
    path: "/programs/medicine",
    name: "Medicine Pathway (UCAT & Interview Program)",
    description:
      "One-on-one UCAT preparation and medicine interview coaching from tutors who are current medical students.",
    audience: "Students applying for medicine and dentistry",
  },
  {
    path: "/programs/classes",
    name: "Subject Classes + Crash Courses",
    description: "Small group SACE subject classes and intensive crash courses.",
    audience: "Year 11–12 students",
  },
  {
    path: "/programs/ucat",
    name: "Meducate UCAT Program",
    description: "Weekly small group UCAT classes covering every subtest.",
    audience: "Year 11–12 students preparing for the UCAT",
  },
];

const servicesSchema = {
  "@context": "https://schema.org",
  "@graph": services.map((service) => ({
    "@type": "Service",
    "@id": `${SITE_URL}${service.path}#service`,
    name: service.name,
    description: service.description,
    url: `${SITE_URL}${service.path}`,
    serviceType: "Tutoring",
    provider: { "@id": `${SITE_URL}/#organization` },
    areaServed: { "@type": "City", name: "Adelaide" },
    audience: { "@type": "EducationalAudience", educationalRole: "student", audienceType: service.audience },
  })),
};

export default function HomePage() {
  return (
    <>
      <JsonLd data={servicesSchema} />
      <HomeClient />
    </>
  );
}
