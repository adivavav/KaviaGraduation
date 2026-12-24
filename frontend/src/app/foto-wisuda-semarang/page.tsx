import type { Metadata } from "next";
import { CitySeoLanding } from "@/components/CitySeoLanding";

export const metadata: Metadata = {
  title: "Jasa Fotografer & Foto Wisuda Semarang Mulai Rp 250.000",
  description:
    "Jasa fotografer & foto wisuda profesional di Semarang (UNDIP, UNNES, UDINUS, Unika Soegijapranata, UIN Walisongo, Polines) serta spot Kota Lama Semarang & Lawang Sewu.",
  alternates: { canonical: "/foto-wisuda-semarang" },
  keywords: [
    "fotografer wisuda semarang",
    "jasa foto wisuda semarang",
    "foto wisuda UNDIP UNNES UDINUS",
    "foto wisuda kota lama semarang",
  ],
};

export default function FotoWisudaSemarangPage() {
  return (
    <CitySeoLanding
      cityKey="Semarang"
      cityDisplay="Semarang"
      slug="foto-wisuda-semarang"
      headline="Jasa Fotografer & Foto Wisuda Semarang"
      lead="Layanan fotografer wisuda editorial untuk lulusan di Semarang. Melayani sesi outdoor kampus di UNDIP, UNNES, UDINUS, Unika Soegijapranata, Polines, dan UIN Walisongo, hingga spot ikonik seperti Kota Lama Semarang, Lawang Sewu, dan Sam Poo Kong."
      heroImage="/images/kavia/tt-uny-campus.jpg"
      heroAlt="Foto wisuda outdoor Semarang oleh fotografer Kavia Graduation"
    />
  );
}
