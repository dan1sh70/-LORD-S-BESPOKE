import React, { useEffect, useState } from 'react';
import apiClient from '../../shared/apiClient';
import { Palette, Ruler, Loader2 } from 'lucide-react';

const MEASUREMENT_GUIDES = {
  Shirt: ['Neck (Collar)', 'Chest', 'Waist', 'Shoulder', 'Sleeve Length', 'Shirt Length'],
  Pant: ['Waist', 'Hip', 'Inseam', 'Outseam', 'Thigh', 'Bottom Opening'],
  Suit: ['Chest', 'Waist', 'Shoulder', 'Jacket Length', 'Sleeve', 'Trouser Waist', 'Trouser Outseam'],
  Kurta: ['Chest', 'Waist', 'Shoulder', 'Kurta Length', 'Sleeve'],
  Sherwani: ['Neck', 'Chest', 'Waist', 'Shoulder', 'Sherwani Length', 'Sleeve']
};

const DesignStudioPage = () => {
  const [settings, setSettings] = useState(null);
  const [selectedGarment, setSelectedGarment] = useState('Shirt');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get('/settings')
      .then((res) => setSettings(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-amber-600">
        <Loader2 className="w-7 h-7 animate-spin" />
      </div>
    );
  }

  const qualities = settings?.clothQualities || [];
  const garments = settings?.garmentTypes || [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <Palette className="w-6 h-6 text-amber-600" /> Bespoke Design &amp; Rate Studio
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">Live stitching rate cards &amp; standard garment measurement checklists</p>
      </div>

      <div className="card p-5 space-y-4">
        <div className="flex items-center gap-2 text-amber-700">
          <Ruler className="w-4 h-4" />
          <h3 className="text-sm font-bold uppercase tracking-wider">Garment Measurement Points</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {garments.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setSelectedGarment(g)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                selectedGarment === g ? 'bg-amber-600 text-white shadow-xs' : 'bg-slate-50 text-slate-600 border border-slate-200 hover:text-slate-900'
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <p className="text-xs font-bold uppercase text-slate-500">{selectedGarment} Measurement Checklist</p>
            <ul className="space-y-1.5 text-sm text-slate-700">
              {(MEASUREMENT_GUIDES[selectedGarment] || ['Chest', 'Waist', 'Shoulder', 'Length', 'Sleeve']).map((pt) => (
                <li key={pt} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
                  {pt}
                </li>
              ))}
            </ul>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <p className="text-xs font-bold uppercase text-slate-500">{selectedGarment} Rate by Cloth Quality</p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {qualities.map((q) => (
                <div key={q} className="flex justify-between p-2 rounded bg-white border border-slate-200">
                  <span className="text-slate-600">{q}</span>
                  <span className="font-bold text-amber-700">
                    ₹{Number(settings?.stitchingRates?.[q]?.[selectedGarment] || 500).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DesignStudioPage;
