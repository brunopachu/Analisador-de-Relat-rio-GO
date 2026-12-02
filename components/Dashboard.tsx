import React, { useState, useMemo, useEffect } from 'react';
import { ProcessedData, ProcessedRow } from '../types';
import { 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  LineChart, Line, BarChart, Bar, ReferenceLine
} from 'recharts';
import { AlertCircle, CheckCircle, FileText, Download, Bus, User, Calendar, Filter, X, RefreshCw, MessageSquare, Clock } from 'lucide-react';
import { downloadExcel, extractVehicleIdsFromJustification } from '../utils/excelProcessor';

const isJustificationEmpty = (msg?: string) => {
  const trimmed = String(msg || '').trim();
  return !trimmed || trimmed.toLowerCase() === '(vazio)';
};

interface DashboardProps {
  data: ProcessedData;
  onReset: () => void;
}

// Helper to format date for display
const formatDate = (dateStr: string) => {
  const str = String(dateStr);
  
  // Handle YYYYMMDD (e.g. 20231025)
  if (/^\d{8}$/.test(str)) {
    const year = str.substring(0, 4);
    const month = str.substring(4, 6);
    const day = str.substring(6, 8);
    return `${day}/${month}/${year}`;
  }
  
  // Handle YYYY-MM-DD (e.g. 2023-10-25)
  if (str.includes('-')) {
    const parts = str.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
  }
  
  return str;
};

// Helper for Axis (Short date DD/MM)
const formatAxisDate = (dateStr: string) => {
  const str = String(dateStr);
  
  // Handle YYYYMMDD
  if (/^\d{8}$/.test(str)) {
    const month = str.substring(4, 6);
    const day = str.substring(6, 8);
    return `${day}/${month}`;
  }

  // Handle YYYY-MM-DD
  if (str.includes('-')) {
    const parts = str.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}`;
    }
  }

  return str;
};

// Custom Tooltip for detailed daily info
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const item = payload[0].payload;
    const dateStr = formatDate(label);
    
    return (
      <div 
        className="bg-white p-3 border border-gray-200 shadow-lg rounded-md text-sm z-50 relative"
        style={{ backgroundColor: '#ffffff', color: '#1f2937' }} // Explicit background and base text color
      >
        <p 
          className="font-bold mb-2 border-b border-gray-100 pb-1"
          style={{ color: '#000000' }} // Force pure black for the date header
        >
          {`Dia ${dateStr}`}
        </p>
        <p className="mb-1" style={{ color: '#002E5D' }}>
          <span className="font-semibold">Cumprimento:</span> {(item.percentPass * 100).toFixed(2)}%
        </p>
        <p style={{ color: '#4b5563' }}>
          <span className="font-semibold">Total Viagens:</span> {item.total}
        </p>
        <p style={{ color: '#16a34a' }}>
          <span className="font-semibold">Sucesso:</span> {item.pass}
        </p>
        <p style={{ color: '#dc2626' }}>
          <span className="font-semibold">Falhas:</span> {item.fail}
        </p>
      </div>
    );
  }
  return null;
};

const DataModal = ({ isOpen, onClose, title, data }: { isOpen: boolean; onClose: () => void; title: string; data: ProcessedRow[] }) => {
  const [justificationFilter, setJustificationFilter] = useState<'all' | 'empty' | 'filled'>('all');

  useEffect(() => {
    if (isOpen) {
      setJustificationFilter('all');
    }
  }, [isOpen, title]);

  if (!isOpen) return null;

  const unjustifiedCount = data.filter(row => isJustificationEmpty(row.pto_message)).length;
  const justifiedCount = data.length - unjustifiedCount;

  const displayedData = data.filter(row => {
    const empty = isJustificationEmpty(row.pto_message);
    if (justificationFilter === 'empty') return empty;
    if (justificationFilter === 'filled') return !empty;
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4 animate-fade-in">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-6xl max-h-[85vh] flex flex-col">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border-b border-gray-200">
          <div>
            <h3 className="text-lg font-medium text-gray-900">{title}</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              {data.length} {data.length === 1 ? 'viagem' : 'viagens'} ({justifiedCount} justificadas, {unjustifiedCount} por justificar)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-md shadow-sm bg-gray-100 p-0.5">
              <button
                type="button"
                onClick={() => setJustificationFilter('all')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${justificationFilter === 'all' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
              >
                Todas ({data.length})
              </button>
              <button
                type="button"
                onClick={() => setJustificationFilter('empty')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${justificationFilter === 'empty' ? 'bg-white text-amber-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
              >
                Por justificar ({unjustifiedCount})
              </button>
              <button
                type="button"
                onClick={() => setJustificationFilter('filled')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${justificationFilter === 'filled' ? 'bg-white text-green-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
              >
                Justificadas ({justifiedCount})
              </button>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-500 transition-colors ml-2">
              <X className="h-6 w-6" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-4">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 sticky top-0 z-10">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Data</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trip ID</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Veículo</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Condutor</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hora</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Justificação (pto_message)</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {displayedData.length > 0 ? (
                displayedData.map((row, idx) => {
                  const emptyMsg = isJustificationEmpty(row.pto_message);
                  return (
                    <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">{formatDate(row.operational_date)}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500 font-mono">{row.trip_id}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">{row.vehicle_ids}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">{row.driver_ids}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">{row.start_time_scheduled}</td>
                      <td className="px-4 py-3 text-sm max-w-sm">
                        {emptyMsg ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                            Ainda não justificada
                          </span>
                        ) : (
                          <span className="text-gray-800 break-words">{row.pto_message}</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-500">
                    Nenhuma viagem encontrada com este filtro de justificação.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-gray-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};

export const Dashboard: React.FC<DashboardProps> = ({ data, onReset }) => {
  const [selectedDate, setSelectedDate] = useState<string>('all');
  const [modalState, setModalState] = useState<{ isOpen: boolean; title: string; data: ProcessedRow[] }>({
    isOpen: false,
    title: '',
    data: []
  });

  const openModal = (title: string, data: ProcessedRow[]) => {
    setModalState({ isOpen: true, title, data });
  };

  const closeModal = () => {
    setModalState(prev => ({ ...prev, isOpen: false }));
  };

  // 1. Calculate KPIs based on selection
  const kpiData = useMemo(() => {
    if (selectedDate === 'all') {
      const totalProcessed = data.summaryByDay.reduce((acc, curr) => acc + curr.total, 0);
      const totalFailures = data.summaryByDay.reduce((acc, curr) => acc + curr.fail, 0);
      const totalPass = data.summaryByDay.reduce((acc, curr) => acc + curr.pass, 0);
      const globalCompliance = totalProcessed > 0 ? ((totalPass / totalProcessed) * 100).toFixed(2) : "0.00";
      return { totalProcessed, totalFailures, compliance: globalCompliance };
    } else {
      const dayStats = data.summaryByDay.find(d => d.date === selectedDate);
      if (dayStats) {
        return {
          totalProcessed: dayStats.total,
          totalFailures: dayStats.fail,
          compliance: (dayStats.percentPass * 100).toFixed(2)
        };
      }
      return { totalProcessed: 0, totalFailures: 0, compliance: "0.00" };
    }
  }, [data, selectedDate]);

  // 2. Filter Failures Data (MainData) for Tables and Hourly Charts
  const filteredFailures = useMemo(() => {
    if (selectedDate === 'all') {
      return data.mainData;
    }
    return data.mainData.filter(row => row.operational_date === selectedDate);
  }, [data.mainData, selectedDate]);

  // 3. Dynamic Top Tables & Justification Breakdown based on filtered data
  const {
    dynamicErrorsByCar,
    dynamicErrorsByDriver,
    dynamicErrorsByJustification,
    justificationSummary
  } = useMemo(() => {
    const unjustifiedRows = filteredFailures.filter(r => isJustificationEmpty(r.pto_message));
    const justifiedRowsCount = filteredFailures.length - unjustifiedRows.length;
    const summary = {
      unjustifiedCount: unjustifiedRows.length,
      justifiedCount: justifiedRowsCount,
      justifiedPercent: filteredFailures.length > 0
        ? ((justifiedRowsCount / filteredFailures.length) * 100).toFixed(1)
        : '0.0'
    };

    if (selectedDate === 'all' && data.errorsByJustification) {
      return { 
        dynamicErrorsByCar: data.errorsByCar, 
        dynamicErrorsByDriver: data.errorsByDriver,
        dynamicErrorsByJustification: data.errorsByJustification,
        justificationSummary: summary
      };
    }

    const carMap = new Map<string, string[]>();
    const driverMap = new Map<string, string[]>();
    const justificationMap = new Map<string, string[]>();

    filteredFailures.forEach(row => {
      const rowVehicleIds = new Set<string>();
      const vid = String(row.vehicle_ids || "").trim();
      if (vid && vid !== "(vazio)") {
         rowVehicleIds.add(vid);
      }

      const justificationVids = extractVehicleIdsFromJustification(row.pto_message);
      justificationVids.forEach(jVid => {
         const alreadyRepresented = vid && vid !== "(vazio)" && vid.split(/[|,;\s]+/).includes(jVid);
         if (!alreadyRepresented) {
           rowVehicleIds.add(jVid);
         }
      });

      rowVehicleIds.forEach(vehicleId => {
         if (!carMap.has(vehicleId)) carMap.set(vehicleId, []);
         carMap.get(vehicleId)!.push(row["TRIP ID New"]);
      });

      const did = String(row.driver_ids || "").trim();
      if (did && did !== "(vazio)") {
        if (!driverMap.has(did)) driverMap.set(did, []);
        driverMap.get(did)!.push(row["TRIP ID New"]);
      }

      const rawMsg = String(row.pto_message || "").trim();
      const jKey = (!rawMsg || rawMsg.toLowerCase() === "(vazio)") ? "" : rawMsg;
      if (!justificationMap.has(jKey)) justificationMap.set(jKey, []);
      justificationMap.get(jKey)!.push(row["TRIP ID New"]);
    });

    const sortFn = (a: any, b: any) => b.count - a.count;

    return {
      dynamicErrorsByCar: Array.from(carMap.entries()).map(([id, tripIds]) => ({ id, count: tripIds.length, tripIds })).sort(sortFn),
      dynamicErrorsByDriver: Array.from(driverMap.entries()).map(([id, tripIds]) => ({ id, count: tripIds.length, tripIds })).sort(sortFn),
      dynamicErrorsByJustification: Array.from(justificationMap.entries())
        .map(([message, tripIds]) => ({ message, isEmpty: message === "", count: tripIds.length, tripIds }))
        .sort((a, b) => {
          if (b.count !== a.count) return b.count - a.count;
          if (a.isEmpty !== b.isEmpty) return a.isEmpty ? -1 : 1;
          return a.message.localeCompare(b.message);
        }),
      justificationSummary: summary
    };
  }, [filteredFailures, data, selectedDate]);

  // 4. Calculate Hourly Data for Single Day View
  const hourlyData = useMemo(() => {
    if (selectedDate === 'all') return [];

    const hours = Array(24).fill(0).map((_, i) => ({ hour: i, count: 0, label: `${String(i).padStart(2, '0')}:00` }));
    
    filteredFailures.forEach(row => {
      // Assuming HH:MM:SS format
      const timeParts = row.start_time_scheduled.split(':');
      if (timeParts.length >= 1) {
        const h = parseInt(timeParts[0], 10);
        if (!isNaN(h) && h >= 0 && h < 24) {
          hours[h].count++;
        }
      }
    });
    return hours;
  }, [filteredFailures, selectedDate]);


  // Chart Scale Logic (Global View)
  const minPercent = Math.min(...data.summaryByDay.map(d => d.percentPass));
  const effectiveMin = Math.min(minPercent, 96.5);
  const yAxisMin = Math.floor(effectiveMin) - 1;
  const domainMin = yAxisMin < 0 ? 0 : yAxisMin;

  const handleDailyBarClick = (entry: any) => {
    if (entry) {
        const date = entry.date;
        const failuresForDay = data.mainData.filter(r => r.operational_date === date);
        openModal(`Falhas do Dia ${formatDate(date)}`, failuresForDay);
    }
  };

  const handleHourlyBarClick = (entry: any) => {
      if (entry) {
          const hour = entry.hour;
          // Filter filteredFailures for this hour
          const failuresForHour = filteredFailures.filter(row => {
              const h = parseInt(row.start_time_scheduled.split(':')[0], 10);
              return h === hour;
          });
          
          openModal(`Falhas às ${entry.label} (${formatDate(selectedDate)})`, failuresForHour);
      }
  };

  const handleTableItemClick = (type: 'vehicle' | 'driver', id: string, tripIds: string[]) => {
      const rows = filteredFailures.filter(r => tripIds.includes(r["TRIP ID New"]));
      const title = type === 'vehicle' ? `Falhas do Veículo ${id}` : `Falhas do Condutor ${id}`;
      openModal(title, rows);
  };

  const handleJustificationItemClick = (message: string, isEmpty: boolean) => {
      const rows = filteredFailures.filter(r => {
          if (isEmpty) return isJustificationEmpty(r.pto_message);
          return String(r.pto_message || '').trim() === message;
      });
      const title = isEmpty
          ? 'Falhas Ainda Não Justificadas (pto_message vazio)'
          : `Falhas Justificadas: "${message}"`;
      openModal(title, rows);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      
      <DataModal 
        isOpen={modalState.isOpen} 
        onClose={closeModal} 
        title={modalState.title} 
        data={modalState.data} 
      />

      {/* Top Header & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Resultados da Análise</h2>
          <p className="text-gray-500">
            {selectedDate === 'all' 
              ? "Visão geral da performance operacional" 
              : `Detalhes operacionais para o dia ${formatDate(selectedDate)}`
            }
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Date Filter */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Calendar className="h-4 w-4 text-gray-500" />
            </div>
            <select
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="pl-10 pr-10 py-2 border border-gray-300 bg-white rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm appearance-none h-full text-gray-700 font-medium cursor-pointer hover:bg-gray-50 transition-colors"
            >
              <option value="all">Todos os Dias</option>
              {data.summaryByDay.map(day => (
                <option key={day.date} value={day.date}>
                  {formatDate(day.date)}
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-0 pr-2 flex items-center pointer-events-none">
              <Filter className="h-4 w-4 text-gray-400" />
            </div>
          </div>

          <button
            onClick={onReset}
            className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Nova Análise
          </button>
          
          <button
            onClick={() => downloadExcel(data)}
            className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-colors"
          >
            <Download className="mr-2 h-4 w-4" />
            Baixar Excel
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white overflow-hidden shadow rounded-lg border border-gray-100">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <FileText className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Total Processado</dt>
                  <dd className="flex items-baseline">
                    <div className="text-2xl font-semibold text-gray-900">{kpiData.totalProcessed.toLocaleString()}</div>
                    <div className="ml-2 flex items-baseline text-sm font-semibold text-gray-500">
                      viagens
                    </div>
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg border border-gray-100">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <AlertCircle className="h-6 w-6 text-red-500" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Total Falhas</dt>
                  <dd className="flex items-baseline">
                    <div className="text-2xl font-semibold text-red-600">{kpiData.totalFailures.toLocaleString()}</div>
                    <div className="ml-2 flex items-baseline text-sm font-semibold text-red-500">
                      incidentes
                    </div>
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg border border-gray-100">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CheckCircle className="h-6 w-6 text-green-500" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Taxa de Cumprimento</dt>
                  <dd className="flex items-baseline">
                    <div className="text-2xl font-semibold text-green-600">{kpiData.compliance}%</div>
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div
          onClick={() => handleJustificationItemClick('', true)}
          className="bg-white overflow-hidden shadow rounded-lg border border-gray-100 hover:border-amber-300 cursor-pointer transition-colors"
          title="Clique para ver as falhas ainda não justificadas"
        >
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Clock className="h-6 w-6 text-amber-500" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Por Justificar (pto_message)</dt>
                  <dd className="flex items-baseline">
                    <div className="text-2xl font-semibold text-amber-600">{justificationSummary.unjustifiedCount.toLocaleString()}</div>
                    <div className="ml-2 flex items-baseline text-xs font-medium text-gray-500">
                      {justificationSummary.justifiedCount.toLocaleString()} justificadas ({justificationSummary.justifiedPercent}%)
                    </div>
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Section - Using flex-col to stack charts vertically for full width */}
      <div className="flex flex-col gap-8">
        {selectedDate === 'all' ? (
          <>
            {/* GLOBAL: Daily Performance Chart */}
            <div className="bg-white shadow rounded-lg p-6 w-full">
              <h3 className="text-lg font-medium leading-6 text-gray-900 mb-4">Performance Diária (% Cumprimento)</h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.summaryByDay} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={formatAxisDate} 
                      stroke="#9ca3af"
                      tick={{ fill: '#374151' }}
                      fontSize={12}
                      minTickGap={30}
                    />
                    <YAxis 
                      domain={[domainMin, 100]} 
                      tickCount={10}
                      stroke="#9ca3af" 
                      tick={{ fill: '#374151' }}
                      fontSize={12}
                      tickFormatter={(value) => `${value.toFixed(1)}%`}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <ReferenceLine 
                      y={97} 
                      stroke="#dc2626" 
                      strokeDasharray="3 3" 
                      label={{ value: 'Meta: 97%', position: 'top', fill: '#dc2626', fontSize: 12, fontWeight: 500 }} 
                    />
                    <Line 
                      type="monotone" 
                      dataKey={(data) => data.percentPass * 100}
                      name="Cumprimento" 
                      stroke="#002E5D" 
                      strokeWidth={3} 
                      dot={{ strokeWidth: 2, r: 4, fill: 'white', stroke: '#002E5D' }}
                      activeDot={{ r: 6, stroke: '#002E5D', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* GLOBAL: Failures vs Success Stacked Bar Chart */}
            <div className="bg-white shadow rounded-lg p-6 w-full">
              <h3 className="text-lg font-medium leading-6 text-gray-900 mb-4">Falhas vs Sucesso por Dia</h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.summaryByDay} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={formatAxisDate} 
                      stroke="#9ca3af"
                      tick={{ fill: '#374151' }}
                      fontSize={12}
                      minTickGap={30}
                    />
                    <YAxis stroke="#9ca3af" tick={{ fill: '#374151' }} fontSize={12} />
                    <Tooltip cursor={{fill: '#f3f4f6'}} content={<CustomTooltip />} />
                    <Legend />
                    <Bar dataKey="pass" name="Sucesso" stackId="a" fill="#10B981" />
                    <Bar 
                      dataKey="fail" 
                      name="Falha" 
                      stackId="a" 
                      fill="#EF4444" 
                      onClick={(data) => handleDailyBarClick(data)}
                      cursor="pointer"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        ) : (
          <>
             {/* DAILY: Hourly Failures Chart */}
             <div className="bg-white shadow rounded-lg p-6 w-full">
              <h3 className="text-lg font-medium leading-6 text-gray-900 mb-4">
                Distribuição de Falhas por Hora ({formatDate(selectedDate)})
              </h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hourlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                    <XAxis 
                      dataKey="label" 
                      stroke="#9ca3af"
                      tick={{ fill: '#374151' }}
                      fontSize={12}
                    />
                    <YAxis stroke="#9ca3af" tick={{ fill: '#374151' }} fontSize={12} allowDecimals={false} />
                    <Tooltip 
                      cursor={{fill: '#f3f4f6'}}
                      contentStyle={{ backgroundColor: '#fff', borderColor: '#e5e7eb', color: '#1f2937' }}
                    />
                    <Legend />
                    <Bar 
                      dataKey="count" 
                      name="Quantidade de Falhas" 
                      fill="#EF4444" 
                      radius={[4, 4, 0, 0]} 
                      onClick={(data) => handleHourlyBarClick(data)}
                      cursor="pointer"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Tables Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Vehicles */}
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
            <h3 className="text-lg font-medium leading-6 text-gray-900 flex items-center">
              <Bus className="mr-2 h-5 w-5 text-gray-500" />
              Veículos com mais Incidentes
            </h3>
            <span className="text-xs text-gray-500 bg-gray-200 rounded-full px-2 py-1">
              {selectedDate === 'all' ? 'Top 10 Geral' : 'Top 10 do Dia'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Veículo ID</th>
                  <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Erros</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {dynamicErrorsByCar.length > 0 ? (
                  dynamicErrorsByCar.slice(0, 10).map((item, idx) => (
                    <tr 
                      key={item.id} 
                      className={`${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-blue-50 cursor-pointer transition-colors`}
                      onClick={() => handleTableItemClick('vehicle', item.id, item.tripIds)}
                      title={`Trip IDs: ${item.tripIds.join(', ')}`}
                    >
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.id}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">{item.count}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={2} className="px-6 py-4 text-center text-sm text-gray-500">Nenhum veículo com erros encontrado neste período.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Drivers */}
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
            <h3 className="text-lg font-medium leading-6 text-gray-900 flex items-center">
              <User className="mr-2 h-5 w-5 text-gray-500" />
              Condutores com mais Incidentes
            </h3>
            <span className="text-xs text-gray-500 bg-gray-200 rounded-full px-2 py-1">
              {selectedDate === 'all' ? 'Top 10 Geral' : 'Top 10 do Dia'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Condutor ID</th>
                  <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Erros</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {dynamicErrorsByDriver.length > 0 ? (
                  dynamicErrorsByDriver.slice(0, 10).map((item, idx) => (
                    <tr 
                      key={item.id} 
                      className={`${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-blue-50 cursor-pointer transition-colors`}
                      onClick={() => handleTableItemClick('driver', item.id, item.tripIds)}
                      title={`Trip IDs: ${item.tripIds.join(', ')}`}
                    >
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.id}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">{item.count}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={2} className="px-6 py-4 text-center text-sm text-gray-500">Nenhum condutor com erros encontrado neste período.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Justifications Breakdown Section (pto_message) */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-200 bg-gray-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-medium leading-6 text-gray-900 flex items-center">
              <MessageSquare className="mr-2 h-5 w-5 text-gray-500" />
              Justificações das Falhas (pto_message)
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Clique numa linha para consultar as viagens correspondentes e os detalhes da falha.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-green-800 bg-green-100 rounded-full px-3 py-1">
              {justificationSummary.justifiedCount} Justificadas
            </span>
            <span className="text-xs font-medium text-amber-800 bg-amber-100 rounded-full px-3 py-1">
              {justificationSummary.unjustifiedCount} Ainda não justificadas
            </span>
            <button
              onClick={() => openModal(
                selectedDate === 'all' ? 'Todas as Falhas' : `Todas as Falhas (${formatDate(selectedDate)})`,
                filteredFailures
              )}
              className="text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md px-3 py-1.5 transition-colors"
            >
              Ver todas as viagens
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Motivo / Justificação (pto_message)</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Viagens</th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">% das Falhas</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {dynamicErrorsByJustification.length > 0 ? (
                dynamicErrorsByJustification.map((item, idx) => {
                  const pct = filteredFailures.length > 0
                    ? ((item.count / filteredFailures.length) * 100).toFixed(1)
                    : '0.0';
                  return (
                    <tr
                      key={item.isEmpty ? '__empty__' : item.message}
                      className={`${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-blue-50 cursor-pointer transition-colors`}
                      onClick={() => handleJustificationItemClick(item.message, item.isEmpty)}
                    >
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">
                        {item.isEmpty ? (
                          <span className="italic text-amber-700">Ainda não justificada (vazio)</span>
                        ) : (
                          <span className="break-words">{item.message}</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {item.isEmpty ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                            Por justificar
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            Justificada
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-700 text-right">{item.count}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">{pct}%</td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={4} className="px-6 py-4 text-center text-sm text-gray-500">Nenhuma falha registada neste período.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};