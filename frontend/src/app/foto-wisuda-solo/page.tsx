import type { Metadata } from "next";
import { CitySeoLanding } from "@/components/CitySeoLanding";

export const metadata: Metadata = {
  title: "Jasa Fotografer & Foto Wisuda Solo (Surakarta) Mulai Rp 250.000",
  description:
    "Jasa fotografer & foto wisuda profesional di Solo / Surakarta (UNS, UMS, ISI Surakarta, UIN Raden Mas Said) dan spot ikonik Keraton Surakarta, Pura Mangkunegaran, De Tjolomadoe.",
  alternates: { canonical: "/foto-wisuda-solo" },
  keywords: [
    "fotografer wisuda solo",
    "jasa foto wisuda surakarta",
    "foto wisuda UNS UMS ISI solo",
    "harga foto wisuda solo",
  ],
};

export default function FotoWisudaSoloPage() {
  return (
    <CitySeoLanding
      cityKey="Solo"
      cityDisplay="Solo (Surakarta)"
      slug="foto-wisuda-solo"
      headline="Jasa Fotografer & Foto Wisuda Solo (Surakarta)"
      lead="Dokumentasi foto dan video wisuda bergaya timeless di Solo dan Surakarta. Tim fotografer Kavia Graduation melayani seluruh kampus seperti UNS, UMS, ISI Surakarta, dan UIN Raden Mas Said, serta lokasi heritage populer seperti Pura Mangkunegaran, Keraton Surakarta, dan De Tjolomadoe."
      heroImage="/images/kavia/tt-sekar-kedhaton.jpg"
      heroAlt="Foto wisuda editorial Solo Surakarta oleh fotografer Kavia Graduation"
    />
  );
}
