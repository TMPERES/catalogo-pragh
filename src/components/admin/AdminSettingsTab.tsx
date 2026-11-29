import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Download,
  RotateCcw,
  Save,
  Upload,
} from 'lucide-react';
import { CatalogSettings, CatalogState } from '../../types';
import { catalogService } from '../../services/catalogService';
import { formatWhatsAppDisplay } from '../../utils/format';

interface AdminSettingsTabProps {
  settings: CatalogSettings;
  onSaveSettings: (settings: CatalogSettings) => void;
  onCatalogReplaced: (nextState: CatalogState) => void;
}

export const AdminSettingsTab: React.FC<AdminSettingsTabProps> = ({
  settings,
  onSaveSettings,
  onCatalogReplaced,
}) => {
  const [whatsappNumber, setWhatsappNumber] = useState(settings.whatsappNumber);
  const [adminPassword, setAdminPassword] = useState(settings.adminPassword);
  const [savedFeedback, setSavedFeedback] = useState('');
  const [backupMessage, setBackupMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = whatsappNumber.replace(/\D/g, '') || '5513996655753';
    const cleanPass = adminPassword.trim() || 'pragh2026';

    onSaveSettings({
      ...settings,
      whatsappNumber: cleanPhone,
      adminPassword: cleanPass,
    });
    setWhatsappNumber(cleanPhone);
    setAdminPassword(cleanPass);
    setSavedFeedback('Configurações salvas com sucesso');
    window.setTimeout(() => setSavedFeedback(''), 2500);
  };

  const handleExportJson = () => {
    const jsonString = catalogService.exportCatalogJson();
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `pragh-lopes-catalogo-${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setBackupMessage({
      type: 'success',
      text: 'Backup JSON exportado com todos os produtos, categorias, banners e configurações.',
    });
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      const restored = catalogService.importCatalogJson(content);
      onCatalogReplaced(restored);
      setWhatsappNumber(restored.settings.whatsappNumber);
      setAdminPassword(restored.settings.adminPassword);
      setBackupMessage({
        type: 'success',
        text: `Catálogo restaurado com ${restored.products.length} produtos e ${restored.banners.length} banners.`,
      });
    } catch (err) {
      setBackupMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Erro ao importar arquivo JSON.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleResetCatalog = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    const defaults = catalogService.resetCatalogToDefault();
    onCatalogReplaced(defaults);
    setWhatsappNumber(defaults.settings.whatsappNumber);
    setAdminPassword(defaults.settings.adminPassword);
    setConfirmReset(false);
    setBackupMessage({
      type: 'success',
      text: 'Catálogo restaurado para os dados padrão originais.',
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Commercial & Security Settings */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
      >
        <div>
          <h2 className="font-display text-sm font-bold text-[#162A63] uppercase">
            Atendimento WhatsApp e Acesso Admin
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure o número receptor das cotações e a senha do painel administrativo.
          </p>
        </div>

        <div>
          <label
            htmlFor="cfg-whatsapp"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            WhatsApp Oficial da Distribuidora (com DDI 55 + DDD)
          </label>
          <input
            id="cfg-whatsapp"
            type="text"
            required
            value={whatsappNumber}
            onChange={(e) => setWhatsappNumber(e.target.value)}
            placeholder="5513996655753"
            className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-tabular rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
          />
          <p className="text-[11px] text-slate-500 mt-1">
            Exibição formatada: <strong>{formatWhatsAppDisplay(whatsappNumber)}</strong>
          </p>
        </div>

        <div>
          <label
            htmlFor="cfg-password"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Senha do Painel Administrativo
          </label>
          <input
            id="cfg-password"
            type="text"
            required
            value={adminPassword}
            onChange={(e) => setAdminPassword(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-tabular rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0099D6]"
          />
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          {savedFeedback ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
              <Check className="w-4 h-4" />
              {savedFeedback}
            </span>
          ) : (
            <span />
          )}

          <button
            type="submit"
            className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Salvar Configurações</span>
          </button>
        </div>
      </form>

      {/* JSON Backup & Restore */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 flex flex-col justify-between">
        <div className="space-y-4">
          <div>
            <h2 className="font-display text-sm font-bold text-[#162A63] uppercase">
              Backup e Restauração de Dados (JSON)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Exporte todo o catálogo (produtos, embalagens, imagens, categorias,
              banners, vendedores e carteira de CNPJ) para salvar uma cópia segura
              ou transferir para outro dispositivo.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleExportJson}
              className="min-h-[48px] px-4 py-3 rounded-lg bg-[#162A63] hover:bg-[#0B193C] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Exportar Catálogo (JSON)</span>
            </button>

            <label className="min-h-[48px] px-4 py-3 rounded-lg border-2 border-[#0099D6] bg-sky-50/50 hover:bg-sky-50 text-[#162A63] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer">
              <Upload className="w-4 h-4 text-[#0099D6]" />
              <span>Importar Catálogo (JSON)</span>
              <input
                type="file"
                accept="application/json,.json"
                onChange={handleImportJson}
                className="hidden"
              />
            </label>
          </div>

          {backupMessage && (
            <div
              role="status"
              className={`p-3 rounded-lg text-xs font-medium border ${
                backupMessage.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {backupMessage.text}
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2 text-xs text-slate-500">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              Deseja desfazer alterações e voltar aos produtos iniciais de
              demonstração?
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {confirmReset && (
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Cancelar
              </button>
            )}
            <button
              type="button"
              onClick={handleResetCatalog}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                confirmReset
                  ? 'bg-rose-600 text-white'
                  : 'border border-rose-300 text-rose-700 hover:bg-rose-50'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>
                {confirmReset ? 'Confirmar Restauração' : 'Restaurar Padrão'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
