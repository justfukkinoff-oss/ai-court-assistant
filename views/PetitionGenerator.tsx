import React, { useState, useEffect } from 'react';
import { draftPetition } from '../services/ai';
import {
  ArrowLeft,
  Loader2,
  Copy,
  Save,
  Trash2,
  History as HistoryIcon,
  Edit,
  Plus,
  FileText,
  Share2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  Globe,
  Mic,
  MicOff,
} from 'lucide-react';
import { CommonViewProps, PetitionFormData } from '../types';
import { jsPDF } from 'jspdf';

interface SavedPetition {
  id: string;
  timestamp: number;
  formData: PetitionFormData;
  content: string;
  name?: string;
}

const STORAGE_KEY = 'habeas_petition_drafts';
const ITEMS_PER_PAGE = 5;

const initialFormState: PetitionFormData = {
  petitioner: '',
  respondent: '',
  convictionCourt: '',
  caseNumber: '',
  sentence: '',
  custodyDate: '',
  grounds: '',
  stateRemedies: '',
  timeliness: '',
  evidence: '',
};

type FieldKey = keyof PetitionFormData;

const PetitionGenerator: React.FC<CommonViewProps> = ({ onBack, language, toggleLanguage }) => {
  const [formData, setFormData] = useState<PetitionFormData>(initialFormState);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [savedPetitions, setSavedPetitions] = useState<SavedPetition[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [listeningField, setListeningField] = useState<FieldKey | null>(null);

  const t = {
    title: language === 'en' ? '§ 2254 Petition' : 'Petición § 2254',
    historyTitle: language === 'en' ? 'Saved Petitions' : 'Peticiones guardadas',
    warning:
      language === 'en'
        ? 'A § 2254 petition must be filed within one year under 28 U.S.C. § 2244(d), and state remedies must be exhausted first. A licensed attorney must review this draft.'
        : 'Una petición § 2254 debe presentarse dentro de un año según 28 U.S.C. § 2244(d), y primero se deben agotar los recursos estatales. Un abogado con licencia debe revisar este borrador.',
    petitioner: language === 'en' ? 'Petitioner: full name and inmate number' : 'Peticionario: nombre completo y número de interno',
    respondent: language === 'en' ? 'Respondent (warden)' : 'Demandado (alcaide)',
    convictionCourt: language === 'en' ? 'Conviction court' : 'Tribunal de condena',
    caseNumber: language === 'en' ? 'Case number' : 'Número de caso',
    sentence: language === 'en' ? 'Offence(s) and sentence imposed' : 'Delito(s) y pena impuesta',
    custodyDate: language === 'en' ? 'In custody since' : 'En custodia desde',
    grounds: language === 'en' ? 'Grounds for relief' : 'Motivos de la solicitud',
    stateRemedies: language === 'en' ? 'State appeals and post-conviction history' : 'Apelaciones estatales e historial post-condena',
    timeliness: language === 'en' ? 'Why the § 2244(d) one-year deadline is met' : 'Por qué se cumple el plazo de un año del § 2244(d)',
    evidence: language === 'en' ? 'Evidence and exhibits (optional)' : 'Pruebas y anexos (opcional)',
    generateBtn: language === 'en' ? 'Draft § 2254 Petition' : 'Redactar petición § 2254',
    generating: language === 'en' ? 'Drafting...' : 'Redactando...',
    viewHistory: language === 'en' ? 'View Saved Petitions' : 'Ver peticiones guardadas',
    generatedTitle: language === 'en' ? 'Draft Petition' : 'Borrador de petición',
    edit: language === 'en' ? 'Edit Details' : 'Editar datos',
    new: language === 'en' ? 'New Petition' : 'Nueva petición',
    noDrafts: language === 'en' ? 'No saved petitions found.' : 'No se encontraron peticiones guardadas.',
    createFirst: language === 'en' ? 'Start a new petition' : 'Crear una nueva petición',
    phPetitioner: language === 'en' ? 'e.g. John A. Doe, Inmate No. 123456' : 'ej. John A. Doe, interno n.º 123456',
    phRespondent: language === 'en' ? 'e.g. Warden, State Correctional Institution' : 'ej. Alcaide, Institución Correccional Estatal',
    phCourt: language === 'en' ? 'e.g. Superior Court of California, County of Los Angeles' : 'ej. Tribunal Superior de California, condado de Los Ángeles',
    phCase: language === 'en' ? 'e.g. CR-2021-004567' : 'ej. CR-2021-004567',
    phSentence: language === 'en' ? 'e.g. PC 211 robbery, second degree; 5 years' : 'ej. PC 211 robo, segundo grado; 5 años',
    phGrounds:
      language === 'en'
        ? 'One ground per line, e.g. ineffective assistance of counsel under Strickland'
        : 'Un motivo por línea, ej. asistencia letrada ineficaz según Strickland',
    phStateRemedies:
      language === 'en'
        ? 'Direct appeal result and date; state habeas or PCR petition and result'
        : 'Resultado y fecha de la apelación directa; petición estatal de hábeas corpus o PCR y resultado',
    phTimeliness:
      language === 'en'
        ? 'Date the judgment became final and any statutory tolling'
        : 'Fecha en que la condena quedó firme y cualquier suspensión legal',
    phEvidence: language === 'en' ? 'Transcripts, affidavits, exhibits' : 'Transcripciones, declaraciones juradas, anexos',
    errReq: language === 'en' ? 'Required' : 'Obligatorio',
    savePrompt: language === 'en' ? 'Save petition as:' : 'Guardar petición como:',
    savedAlert: language === 'en' ? 'Petition saved.' : 'Petición guardada.',
    copyAlert: language === 'en' ? 'Copied to clipboard.' : 'Copiado al portapapeles.',
    deleteConfirm:
      language === 'en' ? 'Delete this saved petition?' : '¿Borrar esta petición guardada?',
    micError:
      language === 'en' ? 'Speech recognition is not supported in this browser.' : 'Este navegador no admite reconocimiento de voz.',
    listening: language === 'en' ? 'Listening...' : 'Escuchando...',
    loading: language === 'en' ? 'Loading...' : 'Cargando...',
    page: language === 'en' ? 'Page' : 'Página',
    of: language === 'en' ? 'of' : 'de',
    pdfError: language === 'en' ? 'Could not create the PDF. Try again.' : 'No se pudo crear el PDF. Inténtelo de nuevo.',
    errorDraft:
      language === 'en' ? 'Could not draft the petition. Check your AI key in Settings.' : 'No se pudo redactar la petición. Revise su clave de IA en Ajustes.',
  };

  const loadPetitions = () => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) setSavedPetitions(parsed);
    } catch (error) {
      console.error('Failed to parse saved petitions', error);
    }
  };

  useEffect(() => {
    if (showHistory) {
      loadPetitions();
      setCurrentPage(1);
    }
  }, [showHistory]);

  const persist = (items: SavedPetition[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    setSavedPetitions(items);
    const pages = Math.ceil(items.length / ITEMS_PER_PAGE);
    if (currentPage > pages && pages > 0) setCurrentPage(pages);
  };

  const handleChange = (field: FieldKey, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const startListening = (field: FieldKey) => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert(t.micError);
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = language === 'es' ? 'es-ES' : 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onstart = () => setListeningField(field);
    recognition.onend = () => setListeningField(null);
    recognition.onerror = () => setListeningField(null);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript as string;
      setFormData((prev) => ({
        ...prev,
        [field]: prev[field] ? `${prev[field]} ${transcript}`.trim() : transcript,
      }));
    };
    recognition.start();
  };

  const validate = (): boolean => {
    const next: Partial<Record<FieldKey, string>> = {};
    (['petitioner', 'convictionCourt', 'grounds'] as FieldKey[]).forEach((field) => {
      if (!formData[field].trim()) next[field] = t.errReq;
    });
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleGenerate = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const result = await draftPetition(formData, language);
      setDraft(result);
    } catch (error) {
      console.error(error);
      setDraft(t.errorDraft);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (!draft) return;
    const fallback = `${formData.petitioner || 'Petition'} - ${new Date().toLocaleDateString()}`;
    const name = window.prompt(t.savePrompt, fallback);
    if (name === null) return;
    const item: SavedPetition = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      formData: { ...formData },
      content: draft,
      name: name || fallback,
    };
    persist([item, ...savedPetitions]);
    alert(t.savedAlert);
  };

  const handleDelete = (id: string, event: React.MouseEvent) => {
    event.stopPropagation();
    if (confirm(t.deleteConfirm)) persist(savedPetitions.filter((item) => item.id !== id));
  };

  const handleLoad = (item: SavedPetition) => {
    setFormData(item.formData);
    setDraft(item.content);
    setErrors({});
    setShowHistory(false);
  };

  const handleEditFromHistory = (event: React.MouseEvent, item: SavedPetition) => {
    event.stopPropagation();
    setFormData(item.formData);
    setDraft('');
    setErrors({});
    setShowHistory(false);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(draft);
    alert(t.copyAlert);
  };

  const handleShare = async () => {
    if (!draft) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: '§ 2254 Petition Draft', text: draft });
        return;
      } catch (error) {
        console.error('Share failed', error);
      }
    }
    handleCopy();
  };

  const handleShareItem = async (event: React.MouseEvent, item: SavedPetition) => {
    event.stopPropagation();
    if (navigator.share) {
      try {
        await navigator.share({ title: item.name || '§ 2254 Petition Draft', text: item.content });
        return;
      } catch (error) {
        console.error('Share failed', error);
      }
    }
    navigator.clipboard.writeText(item.content);
    alert(t.copyAlert);
  };

  const handleDownloadPDF = (content: string, petitioner: string, event?: React.MouseEvent) => {
    if (event) event.stopPropagation();
    try {
      const doc = new jsPDF();
      const margin = 20;
      const maxLineWidth = doc.internal.pageSize.getWidth() - margin * 2;
      const lineHeight = 7;
      const pageHeight = doc.internal.pageSize.getHeight();

      doc.setFontSize(15);
      doc.setFont('helvetica', 'bold');
      doc.text('Petition for Writ of Habeas Corpus', margin, margin);
      doc.setFontSize(11);
      doc.text('28 U.S.C. § 2254 - Draft for attorney review', margin, margin + 7);

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(110);
      doc.text(`Generated on: ${new Date().toLocaleString()}`, margin, margin + 14);
      doc.setTextColor(0);

      const lines = doc.splitTextToSize(content, maxLineWidth);
      let cursorY = margin + 24;
      lines.forEach((line: string) => {
        if (cursorY > pageHeight - margin) {
          doc.addPage();
          cursorY = margin;
        }
        doc.text(line, margin, cursorY);
        cursorY += lineHeight;
      });

      const safeName = (petitioner || 'petition').replace(/[^a-z0-9]/gi, '_').substring(0, 20);
      doc.save(`2254_Petition_${safeName}.pdf`);
    } catch (error) {
      alert(t.pdfError);
    }
  };

  const totalPages = Math.ceil(savedPetitions.length / ITEMS_PER_PAGE);
  const currentItems = savedPetitions.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const renderMicButton = (field: FieldKey) => (
    <button
      onClick={() => startListening(field)}
      className={`absolute right-3 top-9 p-1.5 rounded-full transition-all ${
        listeningField === field ? 'bg-red-500 text-white animate-pulse' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
      }`}
      title={t.listening}
    >
      {listeningField === field ? <MicOff size={16} /> : <Mic size={16} />}
    </button>
  );

  const field = (
    key: FieldKey,
    label: string,
    placeholder: string,
    options: { required?: boolean; textarea?: boolean; type?: 'text' | 'date' } = {}
  ) => (
    <div className="relative">
      <label className="block text-xs text-slate-400 mb-1">
        {label} {options.required && <span className="text-red-400">*</span>}
      </label>
      {options.textarea ? (
        <textarea
          className={`w-full bg-slate-800 border rounded-lg p-3 pr-12 text-white h-28 focus:outline-none focus:border-blue-500 transition-colors ${
            errors[key] ? 'border-red-500/50' : 'border-slate-700'
          }`}
          value={formData[key]}
          onChange={(e) => handleChange(key, e.target.value)}
          placeholder={placeholder}
        />
      ) : (
        <input
          type={options.type || 'text'}
          className={`w-full bg-slate-800 border rounded-lg p-3 pr-12 text-white focus:outline-none focus:border-blue-500 transition-colors ${
            errors[key] ? 'border-red-500/50' : 'border-slate-700'
          }`}
          value={formData[key]}
          onChange={(e) => handleChange(key, e.target.value)}
          placeholder={placeholder}
        />
      )}
      {renderMicButton(key)}
      {errors[key] && (
        <div className="flex items-center mt-1 text-red-400 text-xs">
          <AlertCircle size={12} className="mr-1" /> {errors[key]}
        </div>
      )}
    </div>
  );

  if (showHistory) {
    return (
      <div className="flex flex-col h-full bg-darkbg">
        <div className="p-4 bg-cardbg border-b border-slate-700 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <button onClick={() => setShowHistory(false)} className="text-slate-300 hover:text-white">
              <ArrowLeft size={24} />
            </button>
            <h2 className="text-lg font-bold text-white">{t.historyTitle}</h2>
          </div>
          <button
            onClick={toggleLanguage}
            className="flex items-center space-x-1 bg-slate-700 hover:bg-slate-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors border border-slate-600"
          >
            <Globe size={14} />
            <span>{language === 'en' ? 'Español' : 'English'}</span>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {savedPetitions.length === 0 ? (
            <div className="flex flex-col items-center justify-center mt-20 text-slate-500 space-y-2">
              <FileText size={48} className="opacity-20" />
              <p>{t.noDrafts}</p>
              <button onClick={() => setShowHistory(false)} className="mt-4 text-blue-400 hover:text-blue-300 text-sm font-medium">
                {t.createFirst}
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-3 min-h-[400px]">
                {currentItems.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => handleLoad(item)}
                    className="bg-cardbg p-4 rounded-xl border border-slate-700 flex justify-between items-center hover:bg-slate-800 cursor-pointer transition-colors shadow-sm"
                  >
                    <div className="overflow-hidden mr-3 flex-1">
                      <h4 className="text-white font-medium truncate">
                        {item.name || `§ 2254: ${item.formData.petitioner}`}
                      </h4>
                      <p className="text-xs text-slate-400 mt-1 flex items-center gap-2">
                        <span className="bg-slate-700 px-1.5 py-0.5 rounded text-[10px]">
                          {new Date(item.timestamp).toLocaleDateString()}
                        </span>
                        <span>{new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </p>
                    </div>
                    <div className="flex items-center space-x-1">
                      <button onClick={(e) => handleEditFromHistory(e, item)} className="p-2 text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg">
                        <Edit size={18} />
                      </button>
                      <button onClick={(e) => handleDownloadPDF(item.content, item.formData.petitioner, e)} className="p-2 text-slate-400 hover:text-green-400 hover:bg-green-500/10 rounded-lg">
                        <Download size={18} />
                      </button>
                      <button onClick={(e) => handleShareItem(e, item)} className="p-2 text-slate-400 hover:text-purple-400 hover:bg-purple-500/10 rounded-lg">
                        <Share2 size={18} />
                      </button>
                      <button onClick={(e) => handleDelete(item.id, e)} className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg">
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              {totalPages > 1 && (
                <div className="flex justify-between items-center pt-4 border-t border-slate-700/50">
                  <button onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30">
                    <ChevronLeft size={20} />
                  </button>
                  <span className="text-sm text-slate-400 font-medium">
                    {t.page} {currentPage} {t.of} {totalPages}
                  </span>
                  <button onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30">
                    <ChevronRight size={20} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-darkbg">
      <div className="p-4 bg-cardbg border-b border-slate-700 flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <button onClick={onBack} className="text-slate-300 hover:text-white">
            <ArrowLeft size={24} />
          </button>
          <h2 className="text-lg font-bold text-white">{t.title}</h2>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={toggleLanguage}
            className="flex items-center space-x-1 bg-slate-700 hover:bg-slate-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors border border-slate-600"
          >
            <Globe size={14} />
            <span>{language === 'en' ? 'Español' : 'English'}</span>
          </button>
          <button
            onClick={() => setShowHistory(true)}
            className="text-slate-300 hover:text-white p-2 rounded-lg hover:bg-slate-800 transition-colors"
            title={t.historyTitle}
          >
            <HistoryIcon size={20} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {!draft ? (
          <div className="space-y-4">
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 flex items-start space-x-2">
              <AlertCircle size={16} className="text-yellow-500 mt-0.5 shrink-0" />
              <p className="text-xs text-yellow-200">{t.warning}</p>
            </div>

            {field('petitioner', t.petitioner, t.phPetitioner, { required: true })}
            {field('respondent', t.respondent, t.phRespondent)}
            {field('convictionCourt', t.convictionCourt, t.phCourt, { required: true })}
            {field('caseNumber', t.caseNumber, t.phCase)}
            {field('sentence', t.sentence, t.phSentence)}
            {field('custodyDate', t.custodyDate, '', { type: 'date' })}
            {field('grounds', t.grounds, t.phGrounds, { required: true, textarea: true })}
            {field('stateRemedies', t.stateRemedies, t.phStateRemedies, { textarea: true })}
            {field('timeliness', t.timeliness, t.phTimeliness, { textarea: true })}
            {field('evidence', t.evidence, t.phEvidence)}

            <button
              onClick={handleGenerate}
              disabled={loading}
              className="w-full bg-red-600 text-white py-3 rounded-lg font-bold hover:bg-red-700 transition-colors flex justify-center items-center space-x-2 shadow-lg shadow-red-900/20"
            >
              {loading && <Loader2 className="animate-spin" size={20} />}
              <span>{loading ? t.generating : t.generateBtn}</span>
            </button>

            <button
              onClick={() => setShowHistory(true)}
              className="w-full bg-slate-800 text-slate-300 py-3 rounded-lg font-medium hover:bg-slate-700 hover:text-white transition-colors flex justify-center items-center space-x-2 border border-slate-700"
            >
              <HistoryIcon size={18} />
              <span>{t.viewHistory}</span>
            </button>
          </div>
        ) : (
          <div className="bg-cardbg rounded-xl border border-slate-700 flex flex-col max-h-full shadow-xl">
            <div className="p-4 border-b border-slate-700 flex justify-between items-center bg-slate-800/50 rounded-t-xl">
              <h3 className="font-bold text-white flex items-center gap-2">
                <FileText size={18} className="text-red-400" /> {t.generatedTitle}
              </h3>
              <div className="flex space-x-2">
                <button onClick={handleSave} className="text-green-400 hover:text-green-300 bg-green-900/20 hover:bg-green-900/40 p-1.5 rounded-lg transition-colors">
                  <Save size={18} />
                </button>
                <button
                  onClick={(e) => handleDownloadPDF(draft, formData.petitioner, e)}
                  className="text-yellow-400 hover:text-yellow-300 bg-yellow-900/20 hover:bg-yellow-900/40 p-1.5 rounded-lg transition-colors"
                >
                  <Download size={18} />
                </button>
                <button onClick={handleShare} className="text-purple-400 hover:text-purple-300 bg-purple-900/20 hover:bg-purple-900/40 p-1.5 rounded-lg transition-colors">
                  <Share2 size={18} />
                </button>
                <button onClick={handleCopy} className="text-blue-400 hover:text-blue-300 bg-blue-900/20 hover:bg-blue-900/40 p-1.5 rounded-lg transition-colors">
                  <Copy size={18} />
                </button>
              </div>
            </div>
            <div className="p-4 overflow-y-auto whitespace-pre-wrap text-slate-300 text-sm font-mono leading-relaxed">{draft}</div>
            <div className="p-4 border-t border-slate-700 grid grid-cols-2 gap-3 bg-slate-800/30 rounded-b-xl">
              <button
                onClick={() => setDraft('')}
                className="flex items-center justify-center gap-2 border border-slate-600 text-slate-300 py-2.5 rounded-lg hover:bg-slate-800 hover:text-white transition-colors"
              >
                <Edit size={16} />
                <span>{t.edit}</span>
              </button>
              <button
                onClick={() => {
                  setFormData(initialFormState);
                  setDraft('');
                  setErrors({});
                }}
                className="flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus size={16} />
                <span>{t.new}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PetitionGenerator;
