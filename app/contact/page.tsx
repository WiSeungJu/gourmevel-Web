"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Loader2 } from "lucide-react";
import { EASE, FadeIn, PageHeader } from "@/components/ui/editorial";
import emailjs from "@emailjs/browser";

export default function ContactPage() {
  const [formStatus, setFormStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [selectedType, setSelectedType] = useState('일반 문의');

  const formRef = useRef<HTMLFormElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formRef.current) return;

    setFormStatus('submitting');

    try {
      await emailjs.sendForm(
        'service_hspd6vk',  // Service ID
        'template_otz5a9n', // Template ID
        formRef.current,
        'lPO193BxNbmlVsd8V' // Public Key
      );
      setFormStatus('success');
    } catch (error) {
      console.error('EmailJS Error:', error);
      setFormStatus('error');
      alert('메일 전송에 실패했습니다. 잠시 후 다시 시도해주세요.');
    }
  };

  const contactTypes = [
    '일반 문의',
    '협업 제안',
    '레스토랑 초대',
    '보도 및 미디어'
  ];

  const label = "kicker text-ink/60 group-focus-within:text-green transition-colors duration-500";
  const input =
    "w-full border-b border-ink/20 py-3 bg-transparent text-[16px] text-ink placeholder:text-ink/35 focus:outline-none focus:border-green transition-colors duration-500";

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <Header />

      <main className="flex-grow pb-32 md:pb-40">
        <PageHeader
          kicker="Get in Touch"
          title="Start a Conversation"
          description="숨겨진 맛집으로의 초대든, 창의적인 협업 제안이든 — 우리는 언제나 들을 준비가 되어 있습니다."
        />

        <section className="px-6 md:px-10">
          <div className="max-w-screen-lg mx-auto grid grid-cols-1 md:grid-cols-12 gap-16">
            {/* Info */}
            <FadeIn className="md:col-span-4 space-y-10 text-center md:text-left">
              <div>
                <p className="kicker text-ink/60 mb-3">Email</p>
                <a href="mailto:sean@gourmevel.com" className="font-display text-lg u-line hover:text-green transition-colors duration-500">
                  sean@gourmevel.com
                </a>
              </div>
              <div>
                <p className="kicker text-ink/60 mb-3">Instagram</p>
                <a href="https://www.instagram.com/gourmevel/" target="_blank" rel="noopener noreferrer" className="font-display text-lg u-line hover:text-green transition-colors duration-500">
                  @gourmevel
                </a>
              </div>
              <div className="pt-10 border-t border-ink/10">
                <p className="kicker text-ink/60 mb-3">Media Kit</p>
                <a href="/files/Gourmevel-MediaKit.pdf" download className="font-display text-lg u-line hover:text-green transition-colors duration-500">
                  Download 2026 Media Kit
                </a>
              </div>
            </FadeIn>

            {/* Form */}
            <FadeIn delay={0.15} className="md:col-span-8">
              <AnimatePresence mode="wait">
                {formStatus === 'success' ? (
                  <motion.div
                    key="done"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.8, ease: EASE }}
                    className="py-16 text-center border-y border-ink/10"
                  >
                    <p className="kicker text-green">Sent</p>
                    <h3 className="font-display text-[32px] mt-5">Thank you.</h3>
                    <p className="text-[16px] text-ink/65 leading-[1.9] mt-4 break-keep">
                      관심 가져주셔서 감사합니다. 메시지를 확인하는 대로 곧 답변 드리겠습니다.
                    </p>
                    <button onClick={() => setFormStatus('idle')} className="mt-10 nav-serif !text-[12px] u-line text-ink/70 hover:text-ink">
                      다른 메시지 보내기
                    </button>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    ref={formRef}
                    onSubmit={handleSubmit}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.4 }}
                    className="space-y-10"
                  >
                    <fieldset>
                      <legend className="kicker text-ink/60 mb-5">주제</legend>
                      <div className="flex flex-wrap gap-2">
                        {contactTypes.map((type) => {
                          const on = selectedType === type;
                          return (
                            <button
                              key={type}
                              type="button"
                              onClick={() => setSelectedType(type)}
                              aria-pressed={on}
                              className={`px-5 py-2 border text-[14px] transition-colors duration-500 ease-calm ${
                                on ? "bg-ink text-paper border-ink" : "border-ink/20 text-ink/70 hover:border-ink/60 hover:text-ink"
                              }`}
                            >
                              {type}
                            </button>
                          );
                        })}
                      </div>
                      <input type="hidden" name="type" value={selectedType} />
                    </fieldset>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                      <div className="group space-y-1">
                        <label htmlFor="name" className={label}>이름</label>
                        <input type="text" id="name" name="name" required className={input} placeholder="성함" />
                      </div>
                      <div className="group space-y-1">
                        <label htmlFor="email" className={label}>이메일</label>
                        <input type="email" id="email" name="email" required className={input} placeholder="email@address.com" />
                      </div>
                    </div>

                    <div className="group space-y-1">
                      <label htmlFor="company" className={label}>소속 / 회사</label>
                      <input type="text" id="company" name="company" className={input} placeholder="레스토랑 또는 회사명" />
                    </div>

                    <div className="group space-y-1">
                      <label htmlFor="message" className={label}>메시지</label>
                      <textarea
                        id="message"
                        name="message"
                        required
                        rows={5}
                        className={`${input} resize-none leading-[1.8]`}
                        placeholder={
                          selectedType === '협업 제안' || selectedType === '레스토랑 초대'
                            ? "구체적인 제안 내용과 예상 일정, 예산(원고료/초대 범위) 등을 함께 적어주시면 더욱 빠른 검토가 가능합니다."
                            : "문의하실 내용을 자유롭게 적어주세요."
                        }
                      />
                    </div>

                    <div className="pt-2 text-center md:text-right">
                      <button
                        type="submit"
                        disabled={formStatus === 'submitting'}
                        className="inline-flex items-center gap-3 nav-serif !text-[12px] bg-ink text-paper px-10 py-4 hover:bg-green transition-colors duration-700 ease-calm disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {formStatus === 'submitting' ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Sending
                          </>
                        ) : (
                          'Send Message'
                        )}
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </FadeIn>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
