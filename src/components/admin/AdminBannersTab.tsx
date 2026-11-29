import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { BannerTheme, Department, HeroBanner } from '../../types';
import { resizeImageFile } from '../../utils/imageResize';
import { BANNER_THEME_STYLES } from '../HeroBannerCarousel';

interface AdminBannersTabProps {
  banners: HeroBanner[];
  departments: Department[];
  onSaveBanners: (banners: HeroBanner[]) => void;
}

const THEME_LABELS: Record<BannerTheme, string> = {
  verao: 'Verão (Azul Ciano / Sol)',
  'black-friday': 'Black Friday (Preto / Amarelo)',
  natal: 'Natal (Vermelho / Dourado)',
  institutional: 'Institucional (Azul Marinho)',
};

export const AdminBannersTab: React.FC<AdminBannersTabProps> = ({
  banners,
  departments,
  onSaveBanners,
}) => {
  const [editingBanner, setEditingBanner] = useState<HeroBanner | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(''), 2000);
  };

  const openCreate = () => {
    setUploadError('');
    setIsCreating(true);
    setEditingBanner({
      id: `banner-${Date.now().toString(36)}`,
      title: 'NOVA CAMPANHA ATACADO PRAGH LOPES',
      subtitle: 'Condições especiais em caixa fechada para lojistas do Litoral Paulista.',
      badgeText: 'EXCLUSIVO LOJISTAS E CNPJ',
      ctaText: 'Ver Produtos',
      targetCategoryId: 'promocoes',
      theme: 'institutional',
      imageUrl: '',
      active: true,
    });
  };

  const openEdit = (banner: HeroBanner) => {
    setUploadError('');
    setIsCreating(false);
    setEditingBanner({ ...banner });
  };

  const handleToggleActive = (id: string) => {
    onSaveBanners(
      banners.map((b) => (b.id === id ? { ...b, active: !b.active } : b))
    );
    showFeedback('Status do banner atualizado');
  };

  const handleMove = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= banners.length) return;
    const copy = [...banners];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onSaveBanners(copy);
    showFeedback('Ordem dos banners atualizada');
  };

  const handleDelete = (id: string) => {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      return;
    }
    onSaveBanners(banners.filter((b) => b.id !== id));
    setConfirmDeleteId(null);
    showFeedback('Banner removido');
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingBanner) return;
    setUploadError('');
    setIsUploading(true);
    try {
      const dataUrl = await resizeImageFile(file, 1280, 520, 0.8);
      setEditingBanner({ ...editingBanner, imageUrl: dataUrl });
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Erro ao processar imagem do banner.'
      );
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBanner || !editingBanner.title.trim()) return;

    const cleanBanner: HeroBanner = {
      ...editingBanner,
      title: editingBanner.title.trim(),
      subtitle: editingBanner.subtitle.trim(),
      badgeText: editingBanner.badgeText.trim(),
      ctaText: editingBanner.ctaText.trim() || 'Ver Ofertas',
      imageUrl: editingBanner.imageUrl?.trim() || undefined,
    };

    if (isCreating) {
      onSaveBanners([cleanBanner, ...banners]);
      showFeedback('Banner criado e adicionado à vitrine');
    } else {
      onSaveBanners(
        banners.map((b) => (b.id === cleanBanner.id ? cleanBanner : b))
      );
      showFeedback('Banner atualizado');
    }
    setEditingBanner(null);
  };

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-sm font-bold text-[#162A63] uppercase">
            Banners Promocionais Sazonais (Página Inicial)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Ative múltiplas campanhas no carrossel ou pause sem precisar excluir.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {feedback && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-md">
              <Check className="w-3.5 h-3.5" />
              {feedback}
            </span>
          )}
          <button
            type="button"
            onClick={openCreate}
            className="min-h-[44px] px-4 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Banner</span>
          </button>
        </div>
      </div>

      {/* Banners List */}
      <div className="space-y-3">
        {banners.map((banner, idx) => {
          const style = BANNER_THEME_STYLES[banner.theme] || BANNER_THEME_STYLES.institutional;
          const targetLabel =
            departments.find((d) => d.id === banner.targetCategoryId)?.label ||
            banner.targetCategoryId;

          return (
            <div
              key={banner.id}
              className={`bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                !banner.active ? 'opacity-70 bg-slate-50' : ''
              }`}
            >
              {/* Visual Preview Thumbnail */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 flex-1 min-w-0">
                <div
                  className={`relative w-full sm:w-52 h-24 rounded-lg overflow-hidden shrink-0 p-3 flex flex-col justify-between ${style.container}`}
                >
                  {banner.imageUrl && (
                    <>
                      <img
                        src={banner.imageUrl}
                        alt={banner.title}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-[#0B193C]/70" />
                    </>
                  )}
                  <span
                    className={`relative z-10 self-start px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${style.badge}`}
                  >
                    {banner.badgeText || 'Destaque'}
                  </span>
                  <p className="relative z-10 text-white font-display font-bold text-xs line-clamp-2">
                    {banner.title}
                  </p>
                </div>

                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-bold text-[#162A63]">
                      {banner.title}
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                        banner.active
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {banner.active ? 'Ativo na Vitrine' : 'Pausado'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {banner.subtitle}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Tema: <strong className="text-slate-700">{THEME_LABELS[banner.theme]}</strong> · Destino:{' '}
                    <strong className="text-[#162A63]">{targetLabel}</strong>
                  </p>
                </div>
              </div>

              {/* Controls */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleActive(banner.id)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                    banner.active
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {banner.active ? 'Desativar' : 'Ativar'}
                </button>

                <button
                  type="button"
                  onClick={() => handleMove(idx, -1)}
                  disabled={idx === 0}
                  aria-label="Mover banner para cima"
                  className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMove(idx, 1)}
                  disabled={idx === banners.length - 1}
                  aria-label="Mover banner para baixo"
                  className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => openEdit(banner)}
                  aria-label={`Editar banner ${banner.title}`}
                  className="min-h-[40px] px-3 rounded-lg border border-slate-200 text-[#162A63] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-100 cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                  <span>Editar</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(banner.id)}
                  className={`min-h-[40px] px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                    confirmDeleteId === banner.id
                      ? 'bg-rose-600 border-rose-600 text-white'
                      : 'border-slate-200 text-rose-600 hover:bg-rose-50'
                  }`}
                >
                  <Trash2 className="w-4 h-4" />
                  {confirmDeleteId === banner.id && <span>Confirmar</span>}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Banner Modal */}
      {editingBanner && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/60 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label={isCreating ? 'Criar Banner Sazonal' : 'Editar Banner Sazonal'}
        >
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto">
            <div className="px-5 py-3.5 bg-[#162A63] text-white flex items-center justify-between">
              <h3 className="font-display text-base font-bold">
                {isCreating ? 'Novo Banner Sazonal' : 'Editar Banner Sazonal'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingBanner(null)}
                aria-label="Fechar"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
              {/* Live Mini Preview */}
              <div
                className={`relative rounded-xl overflow-hidden p-5 min-h-[130px] flex flex-col justify-center ${
                  BANNER_THEME_STYLES[editingBanner.theme].container
                }`}
              >
                {editingBanner.imageUrl && (
                  <>
                    <img
                      src={editingBanner.imageUrl}
                      alt="Prévia"
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#0B193C]/90 via-[#0B193C]/65 to-[#0B193C]/30" />
                  </>
                )}
                <div className="relative z-10 space-y-1.5">
                  {editingBanner.badgeText && (
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        BANNER_THEME_STYLES[editingBanner.theme].badge
                      }`}
                    >
                      {editingBanner.badgeText}
                    </span>
                  )}
                  <p className="font-display text-lg font-extrabold text-white">
                    {editingBanner.title || 'Título do Banner'}
                  </p>
                  <p className="text-xs text-slate-100/90 max-w-lg">
                    {editingBanner.subtitle}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tema Visual Pré-Definido
                  </label>
                  <select
                    value={editingBanner.theme}
                    onChange={(e) =>
                      setEditingBanner({
                        ...editingBanner,
                        theme: e.target.value as BannerTheme,
                      })
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                  >
                    {Object.entries(THEME_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Categoria Filtrada ao Clicar *
                  </label>
                  <select
                    value={editingBanner.targetCategoryId}
                    onChange={(e) =>
                      setEditingBanner({
                        ...editingBanner,
                        targetCategoryId: e.target.value,
                      })
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Título Principal *
                </label>
                <input
                  type="text"
                  required
                  value={editingBanner.title}
                  onChange={(e) =>
                    setEditingBanner({ ...editingBanner, title: e.target.value })
                  }
                  className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Subtítulo Promocional
                </label>
                <textarea
                  rows={2}
                  value={editingBanner.subtitle}
                  onChange={(e) =>
                    setEditingBanner({ ...editingBanner, subtitle: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Selo de Destaque (ex: EXCLUSIVO LOJISTAS E CNPJ)
                  </label>
                  <input
                    type="text"
                    value={editingBanner.badgeText}
                    onChange={(e) =>
                      setEditingBanner({
                        ...editingBanner,
                        badgeText: e.target.value,
                      })
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Texto do Botão de Ação
                  </label>
                  <input
                    type="text"
                    value={editingBanner.ctaText}
                    onChange={(e) =>
                      setEditingBanner({ ...editingBanner, ctaText: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              {/* Optional Background Image */}
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                <p className="text-xs font-semibold text-slate-700">
                  Imagem de Fundo (Opcional — substitui o fundo gradiente)
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#162A63] hover:bg-[#0B193C] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploading ? 'Processando...' : 'Subir Imagem'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadImage}
                      className="hidden"
                    />
                  </label>
                  {editingBanner.imageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setEditingBanner({ ...editingBanner, imageUrl: '' })
                      }
                      className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      Usar apenas gradiente
                    </button>
                  )}
                </div>
                <input
                  type="url"
                  value={
                    editingBanner.imageUrl?.startsWith('data:')
                      ? ''
                      : editingBanner.imageUrl || ''
                  }
                  onChange={(e) =>
                    setEditingBanner({ ...editingBanner, imageUrl: e.target.value })
                  }
                  placeholder="Ou cole a URL da imagem de fundo..."
                  className="w-full min-h-[38px] px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                />
                {uploadError && (
                  <p className="text-xs text-rose-600 font-medium">{uploadError}</p>
                )}
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingBanner.active}
                  onChange={(e) =>
                    setEditingBanner({ ...editingBanner, active: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#10B981]"
                />
                Banner ativo na vitrine inicial
              </label>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingBanner(null)}
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-sm font-bold cursor-pointer"
                >
                  Salvar Banner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
