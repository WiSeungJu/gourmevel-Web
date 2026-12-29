"use client";

import Image from "next/image";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { FadeIn } from "@/components/ui/editorial";
import LinenIntro from "@/components/about/LinenIntro";
import Principles from "@/components/about/Principles";

const PRINCIPLES = [
  {
    no: "01",
    en: "Resonance",
    ko: "맛의 공명",
    body:
      "우리는 맛이 주는 깊은 여운에 주목합니다. 단순히 미각적인 쾌락을 넘어, 공간과 사람, 그리고 시간이 빚어내는 총체적인 경험이 어떻게 우리 내면에 공명(Resonance)하는지를 기록합니다.",
  },
  {
    no: "02",
    en: "Harmony",
    ko: "문화의 융합",
    body:
      "식탁 위는 서로 다른 문화가 만나는 가장 평화로운 장소입니다. 로컬의 고유한 식재료와 셰프의 철학이 만나 새로운 가치를 만들어내는 융합(Harmony)의 순간을 포착합니다.",
  },
  {
    no: "03",
    en: "Essence",
    ko: "본질의 탐구",
    body:
      "트렌드에 휩쓸리지 않고, 요리의 본질(Essence)에 집중합니다. 화려한 장식보다는 재료 본연의 맛을, 자극적인 연출보다는 진정성 있는 이야기를 전달하려 합니다.",
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <Header overlay />

      <main>
        <LinenIntro />

        <Principles items={PRINCIPLES} />

        {/* Editor's Note */}
        <section className="px-6 md:px-10 pb-32 md:pb-40">
          <div className="max-w-screen-lg mx-auto grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-16 items-start">
            <FadeIn className="md:col-span-5">
              <div className="relative aspect-[4/5] overflow-hidden bg-ink/[0.05]">
                <Image src="/profile-about.jpg" alt="Seungju Wi, Director of Gourmevel" fill sizes="(max-width: 768px) 100vw, 40vw" className="object-cover" />
              </div>
            </FadeIn>

            <FadeIn delay={0.15} className="md:col-span-7 md:pt-6">
              <p className="kicker text-green mb-6">Editor&apos;s Note</p>
              <h3 className="font-serif font-medium text-2xl md:text-[32px] leading-[1.6] break-keep">
                미식은 오감으로 즐기는
                <br /> 가장 고차원적인 예술입니다.
              </h3>
              <div className="text-[16px] text-ink/75 leading-[2] space-y-5 mt-8 break-keep">
                <p>
                  저에게 미식(Gastronomy)은 단순히 배를 채우는 행위가 아닙니다. 접시 위에 펼쳐진 시각적 미학, 코끝을
                  스치는 섬세한 향, 혀끝에서 느껴지는 다채로운 맛과 질감, 그리고 공간을 채우는 음악의 선율까지. 오감이
                  완벽하게 조화를 이룰 때 비로소 완성되는 고차원적인 예술이라고 믿습니다.
                </p>
                <p>
                  Gourmevel은 겉으로만 화려한 유행을 좇지 않습니다. 대신 남들과는 다른 시선으로, 저만의 기준에서
                  진정으로 마음을 움직였던 경험들을 수집합니다.
                </p>
                <p>
                  이곳에 기록된 이야기들을 통해, 미식이 주는 순수한 즐거움과 그 안에 담긴 아름다움이 여러분께도 온전히
                  전해지기를 바랍니다.
                </p>
              </div>
              <div className="mt-12 pt-6 border-t border-ink/10 flex items-baseline justify-between">
                <span>
                  <span className="font-display text-lg tracking-[0.04em]">Seungju Wi</span>
                  <span className="text-sm text-ink/60 ml-3">위승주</span>
                </span>
                <span className="kicker text-ink/60">Director</span>
              </div>
            </FadeIn>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
