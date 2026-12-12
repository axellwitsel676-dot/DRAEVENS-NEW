import { ExternalLink, MessageSquare, Radio, UserCheck, Video } from 'lucide-react';
import { draevenConfig } from '../data/draevenConfig';
import { useSound } from '../audio/SoundContext';

function buildWaLink(number: string, text: string) {
  const cleaned = number.replace(/[^\d]/g, '');
  return `https://wa.me/${cleaned}?text=${encodeURIComponent(text)}`;
}

export function KeepersSection({ id = 'contact' }: { id?: string }) {
  const { primary } = draevenConfig.contacts;
  const socials = draevenConfig.socials;
  const waNumber = primary.whatsappNumber ?? '62881036802811';
  const { playClick } = useSound();

  return (
    <section
      id={id}
      className="relative border-t border-white/8 bg-[#0C1110] py-12 px-4 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="rounded-2xl border border-white/10 bg-[#141C19] p-6 sm:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-[#5CD69C]">
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                <span>Contact Person Resmi</span>
              </div>

              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#F1F5F3]">
                {primary.name}{' '}
                {primary.faceClaim && (
                  <span className="font-sans text-sm font-normal text-[#C0CCC6]/85">
                    · Face Claim: {primary.faceClaim}
                  </span>
                )}
              </h2>

              <p className="text-sm leading-relaxed text-[#C0CCC6] max-w-2xl">
                {primary.role} Hubungi langsung via WhatsApp untuk pertanyaan audisi Trainee,
                pendaftaran Staff, atau informasi agensi.
              </p>

              <div className="pt-1 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#8A9991]">
                <span>WhatsApp: {primary.whatsappDisplay}</span>
                <span aria-hidden="true">·</span>
                <span>Face Claim: {primary.faceClaim}</span>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-3">
              <a
                href={buildWaLink(
                  waNumber,
                  "Halo Xevian, saya ingin bertanya mengenai pendaftaran Trainee di DRAEVEN'S ENTERTAINMENT."
                )}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => playClick()}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#1D6B48] px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#248057] whitespace-nowrap"
              >
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
                <span>Hubungi Xevian (WhatsApp)</span>
              </a>

              <a
                href={buildWaLink(
                  waNumber,
                  "Halo Xevian, saya ingin bertanya mengenai pendaftaran Staff di DRAEVEN'S ENTERTAINMENT."
                )}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => playClick()}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#0F1613] px-5 py-3 text-xs font-medium text-[#F1F5F3] transition-colors hover:border-[#5CD69C]/45 whitespace-nowrap"
              >
                <MessageSquare className="h-4 w-4 text-[#5CD69C]" aria-hidden="true" />
                <span>Tanya Jalur Staff</span>
              </a>
            </div>
          </div>
        </div>

        {/* Official SNS Channels */}
        <div className="rounded-2xl border border-white/10 bg-[#141C19] p-6 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/8">
            <div>
              <p className="text-xs font-medium text-[#5CD69C]">Kanal Resmi</p>
              <h3 className="mt-0.5 font-serif text-2xl font-medium text-[#F1F5F3]">
                Media Sosial DRAEVEN’S ENTERTAINMENT
              </h3>
            </div>
            <p className="text-xs text-[#8A9991]">
              Ikuti pembaruan resmi rilisan RVN dan info audisi.
            </p>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {socials.map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => playClick()}
                className="group flex flex-col justify-between rounded-xl border border-white/8 bg-[#0F1613] p-4 transition-colors hover:border-[#5CD69C]/45"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#5CD69C]">{item.platform}</span>
                    {item.id === 'whatsapp-channel' ? (
                      <Radio className="h-4 w-4 text-[#8A9991] group-hover:text-[#5CD69C]" aria-hidden="true" />
                    ) : (
                      <Video className="h-4 w-4 text-[#8A9991] group-hover:text-[#5CD69C]" aria-hidden="true" />
                    )}
                  </div>
                  <p className="mt-1.5 font-serif text-xl font-medium text-[#F1F5F3] group-hover:text-[#5CD69C] transition-colors">
                    {item.handle}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#8A9991]">
                    {item.description}
                  </p>
                </div>

                <div className="mt-3 pt-3 border-t border-white/8 flex items-center justify-between text-xs font-medium text-[#C0CCC6] group-hover:text-white">
                  <span>Buka {item.platform}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
