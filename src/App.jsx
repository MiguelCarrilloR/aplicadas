import React, { useState } from 'react';
import { Upload, Play, X, CheckCircle2, AlertTriangle, FileText, Zap } from 'lucide-react';

const API_URL = 'https://aplicadas.ue.r.appspot.com/analizar';

const CSVAlgorithmAnalyzer = () => {
  const [file, setFile] = useState(null);
  const [algorithm, setAlgorithm] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Parámetros extra
  const [targetColumn, setTargetColumn] = useState('');   // para regresion / clasificacion
  const [discColumn, setDiscColumn] = useState('');       // para discretizacion
  const [kValue, setKValue] = useState(3);                // para kmedias / kmoda

  // Algoritmos soportados por tu backend Flask
  const algorithms = [
    { id: 'valores_faltantes', name: 'Valores Faltantes' },
    { id: 'discretizacion', name: 'Discretización' },
    { id: 'normalizacion', name: 'Normalización' },
    { id: 'kmedias', name: 'K-Means (Numérico)' },
    { id: 'kmoda', name: 'K-Moda (Categórico)' },
    { id: 'regresion', name: 'Regresión (Predicción)' },
    { id: 'clasificacion', name: 'Clasificación' },
  ];

  const handleFileUpload = (e) => {
    const uploadedFile = e.target.files[0];
    if (uploadedFile && uploadedFile.type === 'text/csv') {
      setFile(uploadedFile);
      setError(null);
      setResults(null);
    } else {
      setError('Archivo no válido. Solo archivos CSV.');
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.type === 'text/csv') {
      setFile(droppedFile);
      setError(null);
      setResults(null);
    } else {
      setError('Archivo no válido. Solo archivos CSV.');
    }
  };

  const removeFile = () => {
    setFile(null);
    setResults(null);
    setError(null);
  };

  const buildParams = () => {
    const params = {};

    if (algorithm === 'discretizacion') {
      if (discColumn) params.columna = discColumn;
      params.n_bins = 4;
      params.metodo = 'frecuencias';
    }

    if (algorithm === 'kmedias' || algorithm === 'kmoda') {
      params.k = Number(kValue) || 3;
    }

    if (algorithm === 'regresion' || algorithm === 'clasificacion') {
      if (targetColumn) {
        params.columna_objetivo = targetColumn;
      }
    }

    return params;
  };

  const handleSubmit = async () => {
    if (!file || !algorithm) {
      setError('Selecciona un archivo y un algoritmo');
      return;
    }

    // Validaciones mínimas para algoritmos que requieren columna objetivo
    if ((algorithm === 'regresion' || algorithm === 'clasificacion') && !targetColumn.trim()) {
      setError('Para regresión y clasificación debes indicar la columna objetivo.');
      return;
    }

    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('algoritmo', algorithm); // nombre que espera Flask

      const params = buildParams();
      formData.append('params', JSON.stringify(params));

      const response = await fetch(API_URL, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Error en la API');
      }

      const data = await response.json();
      setResults(data);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Error al procesar. Intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  // Helpers para mostrar tablas de forma genérica
  const renderTable = (rows) => {
    if (!rows || !rows.length) {
      return <p className="text-sm text-gray-500">Sin datos para mostrar.</p>;
    }

    const cols = Object.keys(rows[0]);

    return (
      <div className="overflow-auto max-h-80 border border-gray-200 rounded-lg">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-100">
            <tr>
              {cols.map((c) => (
                <th key={c} className="px-3 py-2 text-left font-semibold text-gray-700 border-b">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr key={idx} className="odd:bg-white even:bg-gray-50">
                {cols.map((c) => (
                  <td key={c} className="px-3 py-1 border-b text-gray-800">
                    {String(row[c])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderResultadoExtra = () => {
    if (!results || !results.resultado) return null;

    const { algoritmo, resultado } = results;

    // Si el backend mandó error en el resultado de un algoritmo concreto
    if (resultado && resultado.error) {
      return (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex gap-2">
          <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5" />
          <p className="text-sm text-red-700">{resultado.error}</p>
        </div>
      );
    }

    // === K-MEDIAS (NUMÉRICO) ===
    if (algoritmo === 'kmedias') {
      return (
        <div className="mt-6 space-y-4">
          {resultado.conteo_por_cluster && (
            <div>
              <h3 className="text-gray-900 font-semibold mb-2">Elementos por cluster</h3>
              <div className="flex flex-wrap gap-2">
                {Object.entries(resultado.conteo_por_cluster).map(([cluster, count]) => (
                  <div
                    key={cluster}
                    className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-sm"
                  >
                    <span className="font-semibold text-gray-900">Cluster {cluster}: </span>
                    <span className="text-gray-800">{count} filas</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {resultado.centroides && (
            <div>
              <h3 className="text-gray-900 font-semibold mb-2">Centroides</h3>
              <div className="grid md:grid-cols-2 gap-3">
                {resultado.centroides.map((c) => (
                  <div
                    key={c.cluster}
                    className="bg-gray-50 rounded-lg p-3 border border-gray-200 text-xs"
                  >
                    <p className="font-semibold text-gray-900 mb-1">Cluster {c.cluster}</p>
                    <ul className="space-y-0.5">
                      {Object.entries(c.centroide).map(([col, val]) => (
                        <li key={col} className="flex justify-between">
                          <span className="text-gray-700">{col}</span>
                          <span className="text-gray-900 font-mono">
                            {Number(val).toFixed(3)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
          {resultado.preview_clusters && (
            <div>
              <h3 className="text-gray-900 font-semibold mb-2">Vista previa con cluster</h3>
              {renderTable(resultado.preview_clusters)}
            </div>
          )}
        </div>
      );
    }

    // === K-MODA (CATEGÓRICO) ===
    if (algoritmo === 'kmoda') {
      return (
        <div className="mt-6 space-y-4">
          {resultado.conteo_por_cluster && (
            <div>
              <h3 className="text-gray-900 font-semibold mb-2">Elementos por cluster</h3>
              <div className="flex flex-wrap gap-2">
                {Object.entries(resultado.conteo_por_cluster).map(([cluster, count]) => (
                  <div
                    key={cluster}
                    className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-sm"
                  >
                    <span className="font-semibold text-gray-900">Cluster {cluster}: </span>
                    <span className="text-gray-800">{count} filas</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {resultado.modas_cluster && (
            <div>
              <h3 className="text-gray-900 font-semibold mb-2">Moda de atributos por cluster</h3>
              <div className="grid md:grid-cols-2 gap-3">
                {resultado.modas_cluster.map((c) => (
                  <div
                    key={c.cluster}
                    className="bg-gray-50 rounded-lg p-3 border border-gray-200 text-xs"
                  >
                    <p className="font-semibold text-gray-900 mb-1">Cluster {c.cluster}</p>
                    <ul className="space-y-0.5">
                      {Object.entries(c.moda).map(([col, val]) => (
                        <li key={col} className="flex justify-between">
                          <span className="text-gray-700">{col}</span>
                          <span className="text-gray-900 font-mono">{String(val)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {resultado.preview_clusters && (
            <div>
              <h3 className="text-gray-900 font-semibold mb-2">Vista previa con cluster</h3>
              {renderTable(resultado.preview_clusters)}
            </div>
          )}
        </div>
      );
    }

    // === VALORES FALTANTES ===
    if (algoritmo === 'valores_faltantes') {
      return (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <h3 className="text-gray-900 font-semibold mb-3">Faltantes antes</h3>
            <ul className="space-y-1 text-sm">
              {Object.entries(resultado.faltantes_antes || {}).map(([col, val]) => (
                <li key={col} className="flex justify-between">
                  <span className="text-gray-700">{col}</span>
                  <span className="text-gray-900 font-mono">{val}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <h3 className="text-gray-900 font-semibold mb-3">Faltantes después</h3>
            <ul className="space-y-1 text-sm">
              {Object.entries(resultado.faltantes_despues || {}).map(([col, val]) => (
                <li key={col} className="flex justify-between">
                  <span className="text-gray-700">{col}</span>
                  <span className="text-gray-900 font-mono">{val}</span>
                </li>
              ))}
            </ul>
          </div>
          {resultado.preview && (
            <div className="md:col-span-2">
              <h3 className="text-gray-900 font-semibold mb-2">Vista previa después del llenado</h3>
              {renderTable(resultado.preview)}
            </div>
          )}
        </div>
      );
    }

    // === DISCRETIZACIÓN ===
    if (algoritmo === 'discretizacion') {
      return (
        <div className="mt-6 space-y-4">
          {resultado.frecuencias && (
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <h3 className="text-gray-900 font-semibold mb-2">Frecuencias por intervalo</h3>
              <ul className="space-y-1 text-sm">
                {Object.entries(resultado.frecuencias).map(([rango, val]) => (
                  <li key={rango} className="flex justify-between">
                    <span className="text-gray-700">{rango}</span>
                    <span className="text-gray-900 font-mono">{val}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {resultado.preview && (
            <div>
              <h3 className="text-gray-900 font-semibold mb-2">Vista previa</h3>
              {renderTable(resultado.preview)}
            </div>
          )}
        </div>
      );
    }

    // === NORMALIZACIÓN ===
    if (algoritmo === 'normalizacion') {
      return (
        <div className="mt-6 space-y-4">
          {resultado.resumen && (
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <h3 className="text-gray-900 font-semibold mb-3">Resumen de columnas normalizadas</h3>
              <ul className="space-y-2 text-sm">
                {Object.entries(resultado.resumen).map(([col, stats]) => (
                  <li key={col} className="border-b border-gray-200 pb-2">
                    <p className="font-semibold text-gray-900 mb-1">{col}</p>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-xs text-gray-600 mb-1">Antes</p>
                        <p className="text-xs text-gray-700">
                          min: {stats.antes.min?.toFixed ? stats.antes.min.toFixed(3) : stats.antes.min}{' '}
                          | max:{' '}
                          {stats.antes.max?.toFixed ? stats.antes.max.toFixed(3) : stats.antes.max}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600 mb-1">Después</p>
                        <p className="text-xs text-gray-700">
                          min:{' '}
                          {stats.despues.min?.toFixed
                            ? stats.despues.min.toFixed(3)
                            : stats.despues.min}{' '}
                          | max:{' '}
                          {stats.despues.max?.toFixed
                            ? stats.despues.max.toFixed(3)
                            : stats.despues.max}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {resultado.preview && (
            <div>
              <h3 className="text-gray-900 font-semibold mb-2">Vista previa</h3>
              {renderTable(resultado.preview)}
            </div>
          )}
        </div>
      );
    }

    // === REGRESIÓN ===
    if (algoritmo === 'regresion') {
      return (
        <div className="mt-6 space-y-4">
          {resultado.metricas && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <p className="text-gray-600 text-sm mb-1">MAE</p>
                <p className="text-2xl font-bold text-gray-900">
                  {resultado.metricas.MAE?.toFixed
                    ? resultado.metricas.MAE.toFixed(3)
                    : resultado.metricas.MAE}
                </p>
              </div>
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <p className="text-gray-600 text-sm mb-1">MSE</p>
                <p className="text-2xl font-bold text-gray-900">
                  {resultado.metricas.MSE?.toFixed
                    ? resultado.metricas.MSE.toFixed(3)
                    : resultado.metricas.MSE}
                </p>
              </div>
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <p className="text-gray-600 text-sm mb-1">R²</p>
                <p className="text-2xl font-bold text-gray-900">
                  {resultado.metricas.R2?.toFixed
                    ? resultado.metricas.R2.toFixed(3)
                    : resultado.metricas.R2}
                </p>
              </div>
            </div>
          )}
          {resultado.coeficientes && (
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 text-sm">
              <h3 className="text-gray-900 font-semibold mb-2">Coeficientes</h3>
              <ul className="space-y-1">
                {Object.entries(resultado.coeficientes).map(([col, val]) => (
                  <li key={col} className="flex justify-between">
                    <span className="text-gray-700">{col}</span>
                    <span className="text-gray-900 font-mono">
                      {val?.toFixed ? val.toFixed(4) : val}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      );
    }

    // === CLASIFICACIÓN ===
    if (algoritmo === 'clasificacion') {
      const reporte = resultado.reporte_clasificacion || {};
      const clases = resultado.clases || [];

      // Filas por clase
      const filasClases = clases
        .map((clase) => {
          const metrics = reporte[clase];
          if (!metrics) return null;
          return {
            clase,
            precision: metrics.precision,
            recall: metrics.recall,
            f1: metrics['f1-score'],
            soporte: metrics.support,
          };
        })
        .filter(Boolean);

      const macro = reporte['macro avg'];

      return (
        <div className="mt-6 space-y-6">
          {typeof resultado.accuracy === 'number' && (
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <p className="text-gray-600 text-sm mb-1">Accuracy global</p>
              <p className="text-2xl font-bold text-gray-900">
                {(resultado.accuracy * 100).toFixed(1)}%
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Porcentaje de ejemplos correctamente clasificados.
              </p>
            </div>
          )}

          {filasClases.length > 0 && (
            <div>
              <h3 className="text-gray-900 font-semibold mb-2">
                Métricas por clase (precision, recall, F1)
              </h3>
              <div className="overflow-auto max-h-80 border border-gray-200 rounded-lg">
                <table className="min-w-full text-xs">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold text-gray-700 border-b">
                        Clase
                      </th>
                      <th className="px-3 py-2 text-left font-semibold text-gray-700 border-b">
                        Precision
                      </th>
                      <th className="px-3 py-2 text-left font-semibold text-gray-700 border-b">
                        Recall
                      </th>
                      <th className="px-3 py-2 text-left font-semibold text-gray-700 border-b">
                        F1
                      </th>
                      <th className="px-3 py-2 text-left font-semibold text-gray-700 border-b">
                        Soporte
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filasClases.map((row) => (
                      <tr key={row.clase} className="odd:bg-white even:bg-gray-50">
                        <td className="px-3 py-1 border-b text-gray-800">{row.clase}</td>
                        <td className="px-3 py-1 border-b text-gray-800">
                          {(row.precision * 100).toFixed(1)}%
                        </td>
                        <td className="px-3 py-1 border-b text-gray-800">
                          {(row.recall * 100).toFixed(1)}%
                        </td>
                        <td className="px-3 py-1 border-b text-gray-800">
                          {(row.f1 * 100).toFixed(1)}%
                        </td>
                        <td className="px-3 py-1 border-b text-gray-800">{row.soporte}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {macro && (
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 text-xs">
              <h3 className="text-gray-900 font-semibold mb-2">Promedio macro</h3>
              <p className="text-gray-700">
                Precision: {(macro.precision * 100).toFixed(1)}% | Recall:{' '}
                {(macro.recall * 100).toFixed(1)}% | F1:{' '}
                {(macro['f1-score'] * 100).toFixed(1)}%
              </p>
              <p className="mt-1 text-gray-500">
                El promedio macro promedia las métricas por clase sin ponderar por tamaño de clase.
              </p>
            </div>
          )}

          {resultado.matriz_confusion && clases.length > 0 && (
            <div>
              <h3 className="text-gray-900 font-semibold mb-2">Matriz de confusión</h3>
              <div className="overflow-auto max-h-80 border border-gray-200 rounded-lg text-xs">
                <table className="min-w-full">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-3 py-2 border-b" />
                      {clases.map((c) => (
                        <th
                          key={c}
                          className="px-3 py-2 text-center font-semibold text-gray-700 border-b"
                        >
                          Pred: {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {resultado.matriz_confusion.map((row, i) => (
                      <tr key={i} className="odd:bg-white even:bg-gray-50">
                        <td className="px-3 py-1 border-b font-semibold text-gray-700">
                          Real: {clases[i]}
                        </td>
                        {row.map((val, j) => (
                          <td key={j} className="px-3 py-1 border-b text-center text-gray-800">
                            {val}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      );
    }

    // Fallback por si llega un algoritmo que no hemos pintado bonito
    return (
      <div className="mt-6 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-900">
        Este algoritmo aún no tiene vista personalizada, pero la API respondió correctamente.
      </div>
    );
  };

  const selectedAlgorithm = algorithms.find((a) => a.id === algorithm);

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">CSV Analyzer</h1>
          <p className="text-gray-600">
            Carga tu dataset y aplica algoritmos de valores faltantes, discretización, normalización,
            clustering, regresión y clasificación.
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6 shadow-sm">
          {/* Archivo */}
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <FileText className="w-5 h-5 text-red-600" />
              <h2 className="text-lg font-semibold text-gray-900">Archivo CSV</h2>
            </div>

            {!file ? (
              <div
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                className="border-2 border-dashed border-gray-300 rounded-lg p-10 text-center hover:border-red-500 transition-colors cursor-pointer bg-gray-50"
              >
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="file-input"
                />
                <label htmlFor="file-input" className="cursor-pointer block">
                  <Upload className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-700 mb-1">Arrastra el archivo o haz clic</p>
                  <p className="text-sm text-gray-500">Formatos soportados: CSV</p>
                </label>
              </div>
            ) : (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                  <div>
                    <p className="text-gray-900 font-medium">{file.name}</p>
                    <p className="text-sm text-gray-500">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>
                <button
                  onClick={removeFile}
                  className="p-1.5 hover:bg-gray-200 rounded transition-colors"
                >
                  <X className="w-4 h-4 text-gray-600" />
                </button>
              </div>
            )}
          </div>

          {/* Algoritmos */}
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-5 h-5 text-red-600" />
              <h2 className="text-lg font-semibold text-gray-900">Algoritmo</h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {algorithms.map((algo) => (
                <button
                  key={algo.id}
                  onClick={() => setAlgorithm(algo.id)}
                  className={`p-4 rounded-lg border-2 text-left transition-all ${
                    algorithm === algo.id
                      ? 'border-red-500 bg-red-50'
                      : 'border-gray-200 hover:border-gray-300 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-4 h-4 rounded-full border-2 ${
                        algorithm === algo.id ? 'border-red-500' : 'border-gray-300'
                      }`}
                    >
                      {algorithm === algo.id && (
                        <div className="w-2 h-2 rounded-full bg-red-500 m-0.5" />
                      )}
                    </div>
                    <span className="text-gray-900 font-medium">{algo.name}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Parámetros extra según algoritmo */}
          {algorithm && (
            <div className="mb-6 bg-gray-50 border border-gray-200 rounded-lg p-4">
              <h3 className="text-gray-900 font-semibold mb-3">
                Parámetros del algoritmo
                {selectedAlgorithm ? `: ${selectedAlgorithm.name}` : ''}
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(algorithm === 'regresion' || algorithm === 'clasificacion') && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Columna objetivo (y)
                    </label>
                    <input
                      type="text"
                      value={targetColumn}
                      onChange={(e) => setTargetColumn(e.target.value)}
                      placeholder="Ej: precio, clase, label..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-red-400"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Debe coincidir exactamente con el nombre de la columna en el CSV.
                    </p>
                  </div>
                )}

                {algorithm === 'discretizacion' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Columna a discretizar (opcional)
                    </label>
                    <input
                      type="text"
                      value={discColumn}
                      onChange={(e) => setDiscColumn(e.target.value)}
                      placeholder="Si lo dejas vacío toma la primera numérica"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-red-400"
                    />
                  </div>
                )}

                {(algorithm === 'kmedias' || algorithm === 'kmoda') && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Número de clusters (k)
                    </label>
                    <input
                      type="number"
                      value={kValue}
                      min={2}
                      onChange={(e) => setKValue(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-red-400"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {error && (
            <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          <button
            onClick={handleSubmit}
            disabled={loading || !file || !algorithm}
            className={`w-full py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all ${
              loading || !file || !algorithm
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-red-600 hover:bg-red-700 text-white shadow-sm'
            }`}
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Procesando...
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                Ejecutar Análisis
              </>
            )}
          </button>
        </div>

        {/* Resultados */}
        {results && (
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-6">
              <CheckCircle2 className="w-6 h-6 text-green-600" />
              <h2 className="text-xl font-bold text-gray-900">Resultados</h2>
            </div>

            {results.resumen_dataset && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <p className="text-gray-600 text-sm mb-1">Filas</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {results.resumen_dataset.filas}
                    </p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <p className="text-gray-600 text-sm mb-1">Columnas</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {results.resumen_dataset.columnas}
                    </p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <p className="text-gray-600 text-sm mb-1">Algoritmo</p>
                    <p className="text-base font-semibold text-gray-900">
                      {selectedAlgorithm ? selectedAlgorithm.name : results.algoritmo}
                    </p>
                  </div>
                </div>

                <div className="mb-6">
                  <h3 className="text-gray-900 font-semibold mb-2">Vista previa del dataset</h3>
                  {renderTable(results.resumen_dataset.primeras_filas)}
                </div>
              </>
            )}

            {renderResultadoExtra()}
          </div>
        )}
      </div>
    </div>
  );
};

export default CSVAlgorithmAnalyzer;
