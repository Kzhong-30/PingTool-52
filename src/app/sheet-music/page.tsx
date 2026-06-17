'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Search,
  Filter,
  Music2,
  Guitar,
  Piano,
  Drum,
  Wind,
  Mic,
  FileText,
  Plus,
  User,
  BookOpen,
} from 'lucide-react';
import { INSTRUMENT_LABELS, DIFFICULTY_LABELS } from '@/lib/constants';
import { InstrumentType, DifficultyLevel } from '@/generated/prisma/enums';
import { useAuth } from '@/context/AuthContext';


interface SheetMusicItem {
  id: number;
  title: string;
  description: string | null;
  pdfUrl: string;
  instrument: InstrumentType;
  difficulty: DifficultyLevel;
  pageCount: number;
  uploader: {
    id: number;
    name: string;
  };
  _count: {
    annotations: number;
  };
  createdAt: string;
}

const INSTRUMENT_ICONS: Record<string, any> = {
  GUITAR: Guitar,
  PIANO: Piano,
  VIOLIN: Music2,
  DRUMS: Drum,
  FLUTE: Wind,
  SAXOPHONE: Wind,
  TRUMPET: Wind,
  CLARINET: Wind,
  VOICE: Mic,
  OTHER: Music2,
};

const DIFFICULTY_COLORS: Record<string, string> = {
  BEGINNER: 'bg-emerald-100 text-emerald-700',
  INTERMEDIATE: 'bg-amber-100 text-amber-700',
  ADVANCED: 'bg-red-100 text-red-700',
};

export default function SheetMusicPage() {
  const { user } = useAuth();
  const [sheetMusic, setSheetMusic] = useState<SheetMusicItem[]>([]);
  const [filteredSheetMusic, setFilteredSheetMusic] = useState<SheetMusicItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedInstrument, setSelectedInstrument] = useState<string>('');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetchSheetMusic();
  }, []);

  useEffect(() => {
    filterSheetMusic();
  }, [sheetMusic, searchQuery, selectedInstrument, selectedDifficulty]);

  const fetchSheetMusic = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedInstrument) params.append('instrument', selectedInstrument);
      if (selectedDifficulty) params.append('difficulty', selectedDifficulty);
      if (searchQuery) params.append('search', searchQuery);

      const response = await fetch(`/api/sheet-music?${params.toString()}`);
      if (response.ok) {
        const data = await response.json();
        setSheetMusic(data);
        setFilteredSheetMusic(data);
      }
    } catch (error) {
      console.error('Error fetching sheet music:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterSheetMusic = () => {
    let filtered = [...sheetMusic];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.title.toLowerCase().includes(query) ||
          (item.description && item.description.toLowerCase().includes(query)) ||
          item.uploader.name.toLowerCase().includes(query)
      );
    }

    if (selectedInstrument) {
      filtered = filtered.filter((item) => item.instrument === selectedInstrument);
    }

    if (selectedDifficulty) {
      filtered = filtered.filter((item) => item.difficulty === selectedDifficulty);
    }

    setFilteredSheetMusic(filtered);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchSheetMusic();
  };

  const handleFilterChange = () => {
    fetchSheetMusic();
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedInstrument('');
    setSelectedDifficulty('');
  };

  const getInstrumentIcon = (instrument: string) => {
    return INSTRUMENT_ICONS[instrument] || Music2;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <section className="bg-gradient-to-br from-rose-600 to-orange-600 py-16">
        <div className="container-custom">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="heading-lg text-white mb-4">乐谱库</h1>
            <p className="text-rose-100 text-lg mb-8">
              浏览和练习各种乐器的乐谱，提升你的演奏技巧
            </p>

            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 max-w-2xl mx-auto">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="搜索乐谱、上传者..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="form-input pl-12 pr-4 py-4 rounded-xl"
                />
              </div>
              <button type="submit" className="btn-primary px-8 py-4">
                <Search className="w-5 h-5" />
                搜索
              </button>
              <button
                type="button"
                onClick={() => setShowFilters(!showFilters)}
                className="btn-outline sm:hidden py-4"
              >
                <Filter className="w-5 h-5" />
                筛选
              </button>
            </form>
          </div>
        </div>
      </section>

      <div className="container-custom py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <aside
            className={`lg:w-72 flex-shrink-0 ${showFilters ? 'block' : 'hidden lg:block'}`}
          >
            <div className="card p-6 sticky top-24">
              <div className="flex items-center justify-between mb-6">
                <h2 className="heading-md text-lg">筛选条件</h2>
                <button
                  onClick={clearFilters}
                  className="text-sm text-rose-600 hover:text-rose-700"
                >
                  清除全部
                </button>
              </div>

              <div className="mb-6">
                <h3 className="font-medium text-gray-900 mb-3">乐器类型</h3>
                <div className="space-y-2">
                  {Object.entries(INSTRUMENT_LABELS).map(([key, label]) => {
                    const Icon = getInstrumentIcon(key);
                    return (
                      <label
                        key={key}
                        className="flex items-center gap-3 p-2 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
                      >
                        <input
                          type="radio"
                          name="instrument"
                          value={key}
                          checked={selectedInstrument === key}
                          onChange={() => {
                            setSelectedInstrument(selectedInstrument === key ? '' : key);
                            handleFilterChange();
                          }}
                          className="w-4 h-4 text-rose-600 focus:ring-rose-500"
                        />
                        <Icon className="w-5 h-5 text-gray-500" />
                        <span className="text-sm text-gray-700">{label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-medium text-gray-900 mb-3">难度等级</h3>
                <div className="space-y-2">
                  {Object.entries(DIFFICULTY_LABELS).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center gap-3 p-2 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
                    >
                      <input
                        type="radio"
                        name="difficulty"
                        value={key}
                        checked={selectedDifficulty === key}
                        onChange={() => {
                          setSelectedDifficulty(selectedDifficulty === key ? '' : key);
                          handleFilterChange();
                        }}
                        className="w-4 h-4 text-rose-600 focus:ring-rose-500"
                      />
                      <span className={`badge ${DIFFICULTY_COLORS[key]}`}>{label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          <main className="flex-1">
            <div className="flex items-center justify-between mb-6">
              <p className="text-gray-600">
                共 <span className="font-semibold text-gray-900">{filteredSheetMusic.length}</span> 份乐谱
              </p>
              {user?.role === 'TEACHER' && (
                <Link href="/sheet-music/upload" className="btn-primary">
                  <Plus className="w-5 h-5" />
                  上传乐谱
                </Link>
              )}
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="card overflow-hidden animate-pulse">
                    <div className="h-48 bg-gray-200"></div>
                    <div className="p-6 space-y-4">
                      <div className="h-6 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-4 bg-gray-200 rounded w-full"></div>
                      <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                      <div className="flex justify-between pt-2">
                        <div className="h-8 bg-gray-200 rounded w-24"></div>
                        <div className="h-8 bg-gray-200 rounded w-16"></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredSheetMusic.length === 0 ? (
              <div className="card p-12 text-center">
                <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">未找到相关乐谱</h3>
                <p className="text-gray-500 mb-6">
                  尝试调整筛选条件或搜索关键词
                </p>
                <button onClick={clearFilters} className="btn-primary">
                  清除筛选条件
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredSheetMusic.map((item) => {
                  const InstrumentIcon = getInstrumentIcon(item.instrument);
                  return (
                    <Link
                      key={item.id}
                      href={`/sheet-music/${item.id}`}
                      className="card card-hover overflow-hidden group"
                    >
                      <div className="relative h-48 overflow-hidden">
                        <div className="w-full h-full bg-gradient-to-br from-rose-500 to-orange-600 flex items-center justify-center">
                          <FileText className="w-16 h-16 text-white/50" />
                        </div>
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
                        <div className="absolute top-4 left-4 flex gap-2">
                          <span className={`badge ${DIFFICULTY_COLORS[item.difficulty]}`}>
                            {DIFFICULTY_LABELS[item.difficulty]}
                          </span>
                        </div>
                        <div className="absolute bottom-4 left-4 right-4">
                          <div className="flex items-center gap-2 text-white/90 text-sm">
                            <FileText className="w-4 h-4" />
                            <span>{item.pageCount} 页</span>
                          </div>
                        </div>
                      </div>

                      <div className="p-6">
                        <div className="flex items-center gap-2 mb-3">
                          <InstrumentIcon className="w-5 h-5 text-rose-600" />
                          <span className="text-sm text-rose-600 font-medium">
                            {INSTRUMENT_LABELS[item.instrument]}
                          </span>
                        </div>

                        <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2 group-hover:text-rose-600 transition-colors">
                          {item.title}
                        </h3>

                        {item.description && (
                          <p className="text-gray-500 text-sm mb-4 line-clamp-2">
                            {item.description}
                          </p>
                        )}

                        <div className="flex items-center gap-3 mb-4">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-rose-500 to-orange-500 flex items-center justify-center flex-shrink-0">
                            <User className="w-4 h-4 text-white" />
                          </div>
                          <span className="text-sm text-gray-600">{item.uploader.name}</span>
                        </div>

                        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                          <span className="text-sm text-gray-500 flex items-center gap-1">
                            <FileText className="w-4 h-4" />
                            {item.pageCount} 页
                          </span>
                          <span className="text-sm text-gray-500 flex items-center gap-1">
                            <BookOpen className="w-4 h-4" />
                            {item._count.annotations} 条注释
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
