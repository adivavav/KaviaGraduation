import type { Metadata } from "next";
import { CitySeoLanding } from "@/components/CitySeoLanding";

export const metadata: Metadata = {
  title: "Jasa Fotografer & Foto Wisuda Jogja (Yogyakarta) Mulai Rp 250.000",
  description:
    "Jasa fotografer & foto wisuda profesional di Yogyakarta (UGM, UNY, UII, UMY, UPN, UIN Sunan Kalijaga, UAD, Amikom) serta venue heritage Rumah Pesik & Sekar Kedhaton. Booking jadwal online.",
  alternates: { canonical: "/foto-wisuda-jogja" },
  keywords: [
    "fotografer wisuda jogja",
    "jasa foto wisuda yogyakarta",
    "harga foto wisuda jogja",
    "foto wisuda UGM UNY UII UMY",
    "foto wisuda rumah pesik sekar kedhaton",
  ],
};

export default function FotoWisudaJogjaPage() {
  return (
    <CitySeoLanding
      cityKey="Yogyakarta"
      cityDisplay="Yogyakarta"
      slug="foto-wisuda-jogja"
      headline="Jasa Fotografer & Foto Wisuda Yogyakarta (Jogja)"
      lead="Abadikan hari kelulusan Anda bersama fotografer wisuda profesional di Yogyakarta. Melayani sesi foto personal, keluarga, couple, dan grup di seluruh kampus Jogja (UGM, UNY, UII, UMY, UPN, UIN, UAD, Amikom) hingga venue heritage klasik seperti Rumah Pesik, Sekar Kedhaton, dan GalaRasa."
      heroImage="/images/kavia/tt-uii-galarasa.jpg"
      heroAlt="Foto wisuda editorial Yogyakarta oleh fotografer Kavia Graduation"
    />
  );
}
