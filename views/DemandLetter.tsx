import React, { useState } from 'react';
import { draftDemandLetter } from '../services/ai';
import { ArrowLeft, Loader2, Copy, Globe, Download, AlertCircle } from 'lucide-react';
import { CommonViewProps, LetterType } from '../types';
import { jsPDF } from 'jspdf';

const DemandLetter: React.FC<CommonViewProps> = ({ onBack, language, toggleLanguage }) => {
  const [type, setType] = useState<LetterType | ''>('');
  const [recipient, setRecipient] = useState('');
  const [details, setDetails] = useState('');
  const [deadline, setDeadline] = useState('');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const t = {
    title: language === 'en' ? 'Demand Letter' : 'Carta de reclamo',
    typeLabel: language === 'en' ? 'Letter type' : 'Tipo de carta',
    recipientLabel: language === 'en' ? 'Recipient' : 'Destinatario',
    phRecipient: language === 'en' ? 'e.g. Sheriff of Dallas County, Custodian of Records' : 'ej. Alguacil del condado de Dallas, Custodio de registros',
    detailsLabel: language === 'en' ? 'Facts and request' : 'Hechos y solicitud',
    placeholder:
      language === 'en'
        ? 'Names, dates, case and docket numbers, statutes, what you want and why.'
        : 'Nombres, fechas, números de caso y expediente, estatutos, qué pide y por qué.',
    deadlineLabel: language === 'en' ? 'Response deadline' : 'Plazo de respuesta',
    btn: language === 'en' ? 'Draft Letter' : 'Redactar carta',
    loading: language === 'en' ? 'Drafting...' : 'Redactando...',
    select: language === 'en' ? 'Select type...' : 'Seleccione el tipo...',
    resultTitle: language === 'en' ? 'Letter Draft' : 'Borrador de carta',
    draftAnother: language === 'en' ? 'Draft Another' : 'Redactar otra',
    copy: language === 'en' ? 'Copy' : 'Copiar',
    copied: language === 'en' ? 'Copied.' : 'Copiado.',
    error: language === 'en' ? 'Could not draft the letter. Check your AI key in Settings.' : 'No se pudo redactar la carta. Revise su clave de IA en Ajustes.',
    disclaimer:
      language === 'en'
        ? 'This is a draft. A licensed attorney must review it before you send it.'
        : 'Este es un borrador. Un abogado con licencia debe revisarlo antes de enviarlo.',
    pdfError: language === 'en' ? 'Could not create the PDF. Try again.' : 'No se pudo crear el PDF. Inténtelo de nuevo.',
  };

  const types: { value: LetterType; en: string; es: string }[] = [
    { value: LetterType.DEMAND, en: 'Demand for payment', es: 'Reclamo de pago' },
    { value: LetterType.PRESERVATION, en: 'Evidence preservation letter', es: 'Carta de preservación de pruebas' },
    { value: LetterType.PUBLIC_RECORDS, en: 'Public records request', es: 'Solicitud de registros públicos' },
    { value: LetterType.PRETRIAL, en: 'Pretrial release / bail letter', es: 'Carta de libertad provisional / fianza' },
    { value: LetterType.RECORDS, en: 'Request for case records', es: 'Solicitud de registros del caso' },
    { value: LetterType.OTHER, en: 'Other', es: 'Otro' },
  ];

  const handleGenerate = async () => {
    if (!type || !details.trim()) return;
    setLoading(true);
    setError('');
    try {
      const summary = [
        `Type: ${type}`,
        recipient ? `Recipient: ${recipient}` : '',
        deadline ? `Response deadline: ${deadline}` : '',
        `Matter: ${details}`,
      ]
        .filter(Boolean)
        .join('\n');
      const res = await draftDemandLetter(type, summary, language);
      setResult(res);
    } catch (err) {
      console.error(err);
      setError(t.error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = () => {
    try {
      const doc = new jsPDF();
      const margin = 20;
      const maxLineWidth = doc.internal.pageSize.getWidth() - margin * 2;
      const pageHeight = doc.internal.pageSize.getHeight();

      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text(type || 'Letter', margin, margin);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(110);
      doc.text(`Draft generated on: ${new Date().toLocaleString()}`, margin, margin + 7);
      doc.setTextColor(0);

      const lines = doc.splitTextToSize(result, maxLineWidth);
      let cursorY = margin + 18;
      lines.forEach((line: string) => {
        if (cursorY > pageHeight - margin) {
          doc.addPage();
          cursorY = margin;
        }
        doc.text(line, margin, cursorY);
        cursorY += 7;
      });

      const safeName = (recipient || 'letter').replace(/[^a-z0-9]/gi, '_').substring(0, 24);
      doc.save(`Demand_Letter_${safeName}.pdf`);
    } catch (err) {
      alert(t.pdfError);
    }
  };

  return (
    <div className="flex flex-col h-full bg-darkbg">
      <div className="p-4 bg-cardbg border-b border-slate-700 flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <button onClick={onBack} className="text-slate-300 hover:text-white">
            <ArrowLeft size={24} />
          </button>
          <h2 className="text-lg font-bold text-white">{t.title}</h2>
        </div>
        <button
          onClick={toggleLanguage}
          className="flex items-center space-x-1 bg-slate-700 hover:bg-slate-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors border border-slate-600"
        >
          <Globe size={14} />
          <span>{language === 'en' ? 'Español' : 'English'}</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {!result ? (
          <div className="space-y-4">
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 flex items-start space-x-2">
              <AlertCircle size={16} className="text-yellow-500 mt-0.5 shrink-0" />
              <p className="text-xs text-yellow-200">{t.disclaimer}</p>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">
                {t.typeLabel} <span className="text-red-400">*</span>
              </label>
              <select
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:border-orange-500 focus:outline-none appearance-none"
                value={type}
                onChange={(e) => setType(e.target.value as LetterType)}
              >
                <option value="">{t.select}</option>
                {types.map((item) => (
                  <option key={item.value} value={item.value}>
                    {language === 'en' ? item.en : item.es}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">{t.recipientLabel}</label>
              <input
                type="text"
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:border-orange-500 focus:outline-none"
                placeholder={t.phRecipient}
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">
                {t.detailsLabel} <span className="text-red-400">*</span>
              </label>
              <textarea
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white h-40 focus:border-orange-500 focus:outline-none"
                placeholder={t.placeholder}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">{t.deadlineLabel}</label>
              <input
                type="date"
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:border-orange-500 focus:outline-none"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>

            <button
              onClick={handleGenerate}
              disabled={loading || !type || !details.trim()}
              className="w-full bg-orange-600 text-white py-3 rounded-lg font-bold hover:bg-orange-700 transition-colors flex justify-center items-center space-x-2 disabled:opacity-50"
            >
              {loading && <Loader2 className="animate-spin" size={20} />}
              <span>{loading ? t.loading : t.btn}</span>
            </button>

            {error && <p className="text-xs text-red-400">{error}</p>}
          </div>
        ) : (
          <div className="bg-cardbg rounded-xl border border-slate-700 flex flex-col">
            <div className="p-4 border-b border-slate-700 flex justify-between items-center">
              <h3 className="font-bold text-white">{t.resultTitle}</h3>
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(result);
                    alert(t.copied);
                  }}
                  className="text-orange-400 text-sm flex items-center gap-1 hover:text-orange-300"
                >
                  <Copy size={16} /> {t.copy}
                </button>
                <button onClick={handleDownloadPDF} className="text-green-400 text-sm flex items-center gap-1 hover:text-green-300">
                  <Download size={16} /> PDF
                </button>
              </div>
            </div>
            <div className="p-4 overflow-y-auto whitespace-pre-wrap text-slate-300 text-sm font-mono">{result}</div>
            <div className="p-4 border-t border-slate-700 space-y-2">
              <p className="text-[10px] text-slate-500">{t.disclaimer}</p>
              <button
                onClick={() => setResult('')}
                className="w-full border border-slate-600 text-slate-300 py-2 rounded-lg hover:bg-slate-800"
              >
                {t.draftAnother}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DemandLetter;
