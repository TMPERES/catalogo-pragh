import React, { useRef } from 'react';
import { MapPin, MessageCircle, ShieldCheck } from 'lucide-react';
import { COASTAL_CITIES } from '../data/catalog';
import { formatWhatsAppDisplay } from '../utils/format';

interface FooterProps {
  whatsappNumber: string;
  onOpenAdmin: () => void;
  onOpenInquiry: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  whatsappNumber,
  onOpenAdmin,
  onOpenInquiry,
}) => {
  const tapTimestampsRef = useRef<number[]>([]);

  const handleSecretTrigger = () => {
    const now = Date.now();
    const recent = tapTimestampsRef.current.filter((t) => now - t < 600);
    recent.push(now);
    tapTimestampsRef.current = recent;
    if (recent.length >= 2) {
      tapTimestampsRef.current = [];
      onOpenAdmin();
    }
  };

  return (
    <footer className="bg-[#0B193C] text-slate-300 border-t border-[#162A63]">
      {/* Institutional Wholesale Exclusivity Banner */}
      <div className="bg-[#162A63] border-b border-white/10 px-4 py-2.5 text-center">
        <p className="text-xs font-extrabold tracking-wider uppercase text-[#FACC15]">
          VENDA EXCLUSIVA NO ATACADO • ATENDIMENTO SOMENTE PARA LOJISTAS E CNPJ
        </p>
      </div>

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Brand Block */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-white p-0.5 ring-2 ring-white/90 shrink-0 overflow-hidden">
              <img
                src="/assets/aistudio/logo_distribuidora_d830dac3.png"
                alt="PRAGH LOPES Distribuidora"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div>
              <p className="font-display text-base font-extrabold text-white tracking-tight">
                PRAGH LOPES Distribuidora
              </p>
              <p className="text-xs text-[#7DD3FC]">
                Atacado de Utilidades Domésticas e Sazonais
              </p>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-slate-300 max-w-sm">
            Fornecimento institucional em caixas e fardos fechados para bazares,
            lojas de utilidades, supermercados, ferragens e comércios da Baixada
            Santista e Litoral Paulista.
          </p>
        </div>

        {/* Service Region */}
        <div className="space-y-2.5">
          <h3 className="font-display text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-[#0099D6]" />
            Atendimento Litoral Paulista
          </h3>
          <p className="text-xs leading-relaxed text-slate-300">
            {COASTAL_CITIES.join(' · ')}
          </p>
          <p className="text-xs text-slate-300 flex items-center gap-1.5 pt-1">
            <ShieldCheck className="w-4 h-4 text-[#FACC15] shrink-0" />
            Atendimento exclusivo para lojistas e CNPJ
          </p>
        </div>

        {/* Official Channel (Triggers Mandatory Store + CNPJ Identification) */}
        <div className="space-y-3">
          <h3 className="font-display text-xs font-bold uppercase tracking-wider text-white">
            Central de Atendimento e Cotações
          </h3>
          <p className="text-xs text-slate-300">
            Solicite a tabela de atacado e disponibilidade de estoque pelo
            canal oficial ({formatWhatsAppDisplay(whatsappNumber)}):
          </p>
          <button
            type="button"
            onClick={onOpenInquiry}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Atendimento / Consultar Preços</span>
          </button>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400">
          <p>
            {new Date().getFullYear()}{' '}
            <span
              onClick={handleSecretTrigger}
              className="cursor-default select-none"
            >
              @
            </span>{' '}
            PRAGH LOPES Distribuidora — Todos os direitos reservados
          </p>
          <p>Catálogo Digital de Atacado · Sujeito à disponibilidade.</p>
        </div>
      </div>
    </footer>
  );
};
