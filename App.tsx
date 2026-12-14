import { useEffect, useMemo, useState } from 'react';
import { AdBannerSlot } from './components/AdBannerSlot';
import { BottomNav } from './components/BottomNav';
import { CardapioTab } from './components/CardapioTab';
import { DiarioTab } from './components/DiarioTab';
import { Header } from './components/Header';
import { InicioTab } from './components/InicioTab';
import { SaudeTab } from './components/SaudeTab';
import { ShoppingChecklistView } from './components/ShoppingChecklistView';
import { TreinoTab } from './components/TreinoTab';
import { TACO_FOODS } from './data/tacoFoods';
import {
  BloodPressureRecord,
  DailyDiaryLog,
  DiaryByDate,
  DiaryEntry,
  FoodItem,
  GpsActivityRecord,
  HealthProfile,
  Ingredient,
  MealId,
  MealPlan,
  MenstrualPeriodRecord,
  MenstrualSettings,
  PhotoRecord,
  ShoppingItem,
  ShoppingPeriod,
  TabId,
  ThemeMode,
  UnitType,
  WeightRecord,
  WorkoutExercise,
  WorkoutHistoryRecord,
  WorkoutSheet,
} from './types/vitaltrack';
import {
  convertIngredientToDiaryEntry,
  getTodayDateKey,
} from './utils/nutrition';
import { generateShoppingList } from './utils/shopping';
import {
  classifyBloodPressure,
  createEmptyDailyLog,
  loadActiveTab,
  loadBloodPressureRecords,
  loadCalorieGoal,
  loadCheckedMap,
  loadCustomFoods,
  loadDiaryByDate,
  loadExtraShoppingItems,
  loadGpsHistory,
  loadHealthProfile,
  loadMealPlan,
  loadMenstrualPeriods,
  loadMenstrualSettings,
  loadPhotoRecords,
  loadShoppingPeriod,
  loadTheme,
  loadWeightRecords,
  loadWorkoutHistory,
  loadWorkoutSheets,
  saveActiveTab,
  saveBloodPressureRecords,
  saveCalorieGoal,
  saveCheckedMap,
  saveCustomFoods,
  saveDiaryByDate,
  saveExtraShoppingItems,
  saveGpsHistory,
  saveHealthProfile,
  saveMealPlan,
  saveMenstrualPeriods,
  saveMenstrualSettings,
  savePhotoRecords,
  saveShoppingPeriod,
  saveTheme,
  saveWeightRecords,
  saveWorkoutHistory,
  saveWorkoutSheets,
} from './utils/storage';

function createUniqueId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  return `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [activeTab, setActiveTab] = useState<TabId>(() => loadActiveTab());
  const [meals, setMeals] = useState<MealPlan>(() => loadMealPlan());
  const [period, setPeriod] = useState<ShoppingPeriod>(() =>
    loadShoppingPeriod()
  );
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() =>
    loadCheckedMap()
  );
  const [extraItems, setExtraItems] = useState<ShoppingItem[]>(() =>
    loadExtraShoppingItems()
  );
  const [isShoppingOpen, setIsShoppingOpen] = useState(false);

  // Etapa 2: Diário Alimentar & Contador de Calorias
  const [calorieGoal, setCalorieGoal] = useState<number>(() =>
    loadCalorieGoal()
  );
  const [customFoods, setCustomFoods] = useState<FoodItem[]>(() =>
    loadCustomFoods()
  );
  const [diaryByDate, setDiaryByDate] = useState<DiaryByDate>(() =>
    loadDiaryByDate()
  );
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    getTodayDateKey()
  );

  // Etapa 3: Treino & GPS
  const [gpsHistory, setGpsHistory] = useState<GpsActivityRecord[]>(() =>
    loadGpsHistory()
  );
  const [workoutSheets, setWorkoutSheets] = useState<WorkoutSheet[]>(() =>
    loadWorkoutSheets()
  );
  const [workoutHistory, setWorkoutHistory] = useState<WorkoutHistoryRecord[]>(
    () => loadWorkoutHistory()
  );

  // Etapa 4: Saúde
  const [healthProfile, setHealthProfile] = useState<HealthProfile>(() =>
    loadHealthProfile()
  );
  const [weightRecords, setWeightRecords] = useState<WeightRecord[]>(() =>
    loadWeightRecords()
  );
  const [photoRecords, setPhotoRecords] = useState<PhotoRecord[]>(() =>
    loadPhotoRecords()
  );
  const [bpRecords, setBpRecords] = useState<BloodPressureRecord[]>(() =>
    loadBloodPressureRecords()
  );
  const [menstrualSettings, setMenstrualSettings] =
    useState<MenstrualSettings>(() => loadMenstrualSettings());
  const [menstrualPeriods, setMenstrualPeriods] = useState<
    MenstrualPeriodRecord[]
  >(() => loadMenstrualPeriods());

  // Sincroniza classe .dark no elemento raiz e salva preferência
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveActiveTab(activeTab);
  }, [activeTab]);

  useEffect(() => {
    saveMealPlan(meals);
  }, [meals]);

  useEffect(() => {
    saveShoppingPeriod(period);
  }, [period]);

  useEffect(() => {
    saveCheckedMap(checkedMap);
  }, [checkedMap]);

  useEffect(() => {
    saveExtraShoppingItems(extraItems);
  }, [extraItems]);

  useEffect(() => {
    saveCalorieGoal(calorieGoal);
  }, [calorieGoal]);

  useEffect(() => {
    saveCustomFoods(customFoods);
  }, [customFoods]);

  useEffect(() => {
    saveDiaryByDate(diaryByDate);
  }, [diaryByDate]);

  useEffect(() => {
    saveGpsHistory(gpsHistory);
  }, [gpsHistory]);

  useEffect(() => {
    saveWorkoutSheets(workoutSheets);
  }, [workoutSheets]);

  useEffect(() => {
    saveWorkoutHistory(workoutHistory);
  }, [workoutHistory]);

  useEffect(() => {
    saveHealthProfile(healthProfile);
  }, [healthProfile]);

  useEffect(() => {
    saveWeightRecords(weightRecords);
  }, [weightRecords]);

  useEffect(() => {
    savePhotoRecords(photoRecords);
  }, [photoRecords]);

  useEffect(() => {
    saveBloodPressureRecords(bpRecords);
  }, [bpRecords]);

  useEffect(() => {
    saveMenstrualSettings(menstrualSettings);
  }, [menstrualSettings]);

  useEffect(() => {
    saveMenstrualPeriods(menstrualPeriods);
  }, [menstrualPeriods]);

  const generatedShoppingItems = useMemo(
    () => generateShoppingList(meals, period, checkedMap),
    [meals, period, checkedMap]
  );

  const allFoods = useMemo(
    () => [...customFoods, ...TACO_FOODS],
    [customFoods]
  );

  const currentDailyLog = useMemo(
    () => diaryByDate[selectedDate] ?? createEmptyDailyLog(selectedDate),
    [diaryByDate, selectedDate]
  );

  function handleSelectTab(tab: TabId) {
    setActiveTab(tab);
    if (tab !== 'cardapio') {
      setIsShoppingOpen(false);
    }
  }

  // Handlers do Cardápio e Lista de Compras
  function handleAddIngredient(
    mealId: MealId,
    ingredient: Omit<Ingredient, 'id'>
  ) {
    setMeals((prev) => ({
      ...prev,
      [mealId]: [...prev[mealId], { ...ingredient, id: createUniqueId() }],
    }));
  }

  function handleUpdateIngredient(mealId: MealId, updated: Ingredient) {
    setMeals((prev) => ({
      ...prev,
      [mealId]: prev[mealId].map((item) =>
        item.id === updated.id ? updated : item
      ),
    }));
  }

  function handleDeleteIngredient(mealId: MealId, ingredientId: string) {
    setMeals((prev) => ({
      ...prev,
      [mealId]: prev[mealId].filter((item) => item.id !== ingredientId),
    }));
  }

  function handleClearMeal(mealId: MealId) {
    setMeals((prev) => ({
      ...prev,
      [mealId]: [],
    }));
  }

  function handleToggleShoppingItem(key: string, isExtra: boolean) {
    if (isExtra) {
      setExtraItems((prev) =>
        prev.map((item) =>
          item.key === key ? { ...item, checked: !item.checked } : item
        )
      );
      return;
    }

    setCheckedMap((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }

  function handleAddExtraItem(
    name: string,
    quantity: number | null,
    unit: UnitType | null
  ) {
    const newExtra: ShoppingItem = {
      key: `extra_${createUniqueId()}`,
      name,
      quantity,
      unit,
      checked: false,
      isExtra: true,
    };
    setExtraItems((prev) => [...prev, newExtra]);
  }

  function handleDeleteExtraItem(key: string) {
    setExtraItems((prev) => prev.filter((item) => item.key !== key));
  }

  function handleUncheckAll() {
    setCheckedMap({});
    setExtraItems((prev) => prev.map((item) => ({ ...item, checked: false })));
  }

  function handleClearExtras() {
    setExtraItems([]);
  }

  // Handlers do Diário Alimentar
  function handleAdjustWater(deltaMl: number) {
    setDiaryByDate((prev) => {
      const existing = prev[selectedDate] ?? createEmptyDailyLog(selectedDate);
      const nextWater = Math.max(0, existing.waterMl + deltaMl);
      return {
        ...prev,
        [selectedDate]: {
          ...existing,
          waterMl: nextWater,
        },
      };
    });
  }

  function handleSaveDiaryEntry(
    mealId: MealId,
    entryData: Omit<DiaryEntry, 'id'>,
    existingId?: string
  ) {
    setDiaryByDate((prev) => {
      const existingLog =
        prev[selectedDate] ?? createEmptyDailyLog(selectedDate);
      const mealList = existingLog.meals[mealId] ?? [];

      const updatedList = existingId
        ? mealList.map((item) =>
            item.id === existingId ? { ...entryData, id: existingId } : item
          )
        : [...mealList, { ...entryData, id: createUniqueId() }];

      return {
        ...prev,
        [selectedDate]: {
          ...existingLog,
          meals: {
            ...existingLog.meals,
            [mealId]: updatedList,
          },
        },
      };
    });
  }

  function handleDeleteDiaryEntry(mealId: MealId, entryId: string) {
    setDiaryByDate((prev) => {
      const existingLog =
        prev[selectedDate] ?? createEmptyDailyLog(selectedDate);
      return {
        ...prev,
        [selectedDate]: {
          ...existingLog,
          meals: {
            ...existingLog.meals,
            [mealId]: (existingLog.meals[mealId] ?? []).filter(
              (item) => item.id !== entryId
            ),
          },
        },
      };
    });
  }

  function handleImportMealFromCardapio(mealId: MealId): {
    importedCount: number;
    unmatchedCount: number;
  } {
    const sourceIngredients = meals[mealId] ?? [];
    if (sourceIngredients.length === 0) {
      return { importedCount: 0, unmatchedCount: 0 };
    }

    const convertedEntries = sourceIngredients.map((ingredient) =>
      convertIngredientToDiaryEntry(ingredient, allFoods, createUniqueId())
    );

    const unmatchedCount = convertedEntries.filter(
      (entry) => entry.unmatchedFromCardapio
    ).length;

    setDiaryByDate((prev) => {
      const existingLog =
        prev[selectedDate] ?? createEmptyDailyLog(selectedDate);
      return {
        ...prev,
        [selectedDate]: {
          ...existingLog,
          meals: {
            ...existingLog.meals,
            [mealId]: [...(existingLog.meals[mealId] ?? []), ...convertedEntries],
          },
        },
      };
    });

    return {
      importedCount: convertedEntries.length,
      unmatchedCount,
    };
  }

  function handleCreateCustomFood(
    food: Omit<FoodItem, 'id' | 'isCustom'>
  ): FoodItem {
    const created: FoodItem = {
      ...food,
      id: `custom_${createUniqueId()}`,
      isCustom: true,
    };
    setCustomFoods((prev) => [created, ...prev]);
    return created;
  }

  function handleDeleteCustomFood(foodId: string) {
    setCustomFoods((prev) => prev.filter((item) => item.id !== foodId));
  }

  // Handlers de Treino & GPS
  function handleSaveGpsActivity(record: Omit<GpsActivityRecord, 'id'>) {
    setGpsHistory((prev) => [
      { ...record, id: createUniqueId() },
      ...prev,
    ]);
  }

  function handleDeleteGpsActivity(id: string) {
    setGpsHistory((prev) => prev.filter((item) => item.id !== id));
  }

  function handleAddWorkoutSheet(name: string) {
    setWorkoutSheets((prev) => [
      ...prev,
      { id: createUniqueId(), name, exercises: [] },
    ]);
  }

  function handleRenameWorkoutSheet(sheetId: string, name: string) {
    setWorkoutSheets((prev) =>
      prev.map((sheet) => (sheet.id === sheetId ? { ...sheet, name } : sheet))
    );
  }

  function handleDeleteWorkoutSheet(sheetId: string) {
    setWorkoutSheets((prev) => prev.filter((sheet) => sheet.id !== sheetId));
  }

  function handleAddExercise(
    sheetId: string,
    exercise: Omit<WorkoutExercise, 'id'>
  ) {
    setWorkoutSheets((prev) =>
      prev.map((sheet) =>
        sheet.id === sheetId
          ? {
              ...sheet,
              exercises: [
                ...sheet.exercises,
                { ...exercise, id: createUniqueId() },
              ],
            }
          : sheet
      )
    );
  }

  function handleUpdateExercise(
    sheetId: string,
    updated: WorkoutExercise
  ) {
    setWorkoutSheets((prev) =>
      prev.map((sheet) =>
        sheet.id === sheetId
          ? {
              ...sheet,
              exercises: sheet.exercises.map((ex) =>
                ex.id === updated.id ? updated : ex
              ),
            }
          : sheet
      )
    );
  }

  function handleDeleteExercise(sheetId: string, exerciseId: string) {
    setWorkoutSheets((prev) =>
      prev.map((sheet) =>
        sheet.id === sheetId
          ? {
              ...sheet,
              exercises: sheet.exercises.filter((ex) => ex.id !== exerciseId),
            }
          : sheet
      )
    );
  }

  function handleCompleteWorkout(record: Omit<WorkoutHistoryRecord, 'id'>) {
    setWorkoutHistory((prev) => [
      { ...record, id: createUniqueId() },
      ...prev,
    ]);
  }

  function handleDeleteWorkoutHistory(id: string) {
    setWorkoutHistory((prev) => prev.filter((item) => item.id !== id));
  }

  // Handlers de Saúde
  function handleAddWeightRecord(weightKg: number, dateIso: string) {
    setWeightRecords((prev) => [
      { id: createUniqueId(), weightKg, dateIso },
      ...prev,
    ]);
  }

  function handleDeleteWeightRecord(id: string) {
    setWeightRecords((prev) => prev.filter((w) => w.id !== id));
  }

  function handleAddPhotoRecord(
    photoDataUrl: string,
    weightKg: number | null,
    dateIso: string,
    notes?: string
  ) {
    setPhotoRecords((prev) => [
      { id: createUniqueId(), photoDataUrl, weightKg, dateIso, notes },
      ...prev,
    ]);
  }

  function handleDeletePhotoRecord(id: string) {
    setPhotoRecords((prev) => prev.filter((p) => p.id !== id));
  }

  function handleAddBpRecord(
    systolic: number,
    diastolic: number,
    bpm: number | null,
    observation: string | null,
    dateIso: string
  ) {
    const classification = classifyBloodPressure(systolic, diastolic);
    setBpRecords((prev) => [
      {
        id: createUniqueId(),
        systolic,
        diastolic,
        bpm: bpm ?? undefined,
        observation: observation ?? undefined,
        classification,
        dateIso,
      },
      ...prev,
    ]);
  }

  function handleDeleteBpRecord(id: string) {
    setBpRecords((prev) => prev.filter((b) => b.id !== id));
  }

  function handleAddMenstrualPeriod(startIso: string, notes?: string) {
    setMenstrualPeriods((prev) => [
      { id: createUniqueId(), startIso, notes },
      ...prev,
    ]);
  }

  function handleCloseMenstrualPeriod(periodId: string, endIso: string) {
    setMenstrualPeriods((prev) =>
      prev.map((p) => (p.id === periodId ? { ...p, endIso } : p))
    );
  }

  function handleDeleteMenstrualPeriod(id: string) {
    setMenstrualPeriods((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 transition-colors duration-150 dark:bg-zinc-950 dark:text-zinc-100">
      <Header
        theme={theme}
        onToggleTheme={() =>
          setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
        }
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
      />

      <main className="mx-auto w-full max-w-6xl px-4 pt-5 pb-36 sm:px-6 sm:pt-7">
        {activeTab === 'inicio' && (
          <InicioTab
            onNavigateTab={handleSelectTab}
            dailyLog={currentDailyLog}
            calorieGoal={calorieGoal}
            onAdjustWater={handleAdjustWater}
            healthProfile={healthProfile}
            weightRecords={weightRecords}
            gpsHistory={gpsHistory}
            bpRecords={bpRecords}
            menstrualSettings={menstrualSettings}
            menstrualPeriods={menstrualPeriods}
            onOpenShoppingList={() => {
              setActiveTab('cardapio');
              setIsShoppingOpen(true);
            }}
          />
        )}

        {activeTab === 'cardapio' &&
          (isShoppingOpen ? (
            <ShoppingChecklistView
              period={period}
              onChangePeriod={setPeriod}
              generatedItems={generatedShoppingItems}
              extraItems={extraItems}
              onToggleItem={handleToggleShoppingItem}
              onAddExtraItem={handleAddExtraItem}
              onDeleteExtraItem={handleDeleteExtraItem}
              onUncheckAll={handleUncheckAll}
              onClearExtras={handleClearExtras}
              onBack={() => setIsShoppingOpen(false)}
            />
          ) : (
            <CardapioTab
              meals={meals}
              period={period}
              onChangePeriod={setPeriod}
              onAddIngredient={handleAddIngredient}
              onUpdateIngredient={handleUpdateIngredient}
              onDeleteIngredient={handleDeleteIngredient}
              onClearMeal={handleClearMeal}
              onOpenShoppingList={() => setIsShoppingOpen(true)}
            />
          ))}

        {activeTab === 'diario' && (
          <DiarioTab
            selectedDate={selectedDate}
            onChangeDate={setSelectedDate}
            dailyLog={currentDailyLog}
            calorieGoal={calorieGoal}
            onUpdateCalorieGoal={setCalorieGoal}
            onAdjustWater={handleAdjustWater}
            cardapioMeals={meals}
            allFoods={allFoods}
            onSaveDiaryEntry={handleSaveDiaryEntry}
            onDeleteDiaryEntry={handleDeleteDiaryEntry}
            onImportMealFromCardapio={handleImportMealFromCardapio}
            onCreateCustomFood={handleCreateCustomFood}
            onDeleteCustomFood={handleDeleteCustomFood}
          />
        )}

        {activeTab === 'treino' && (
          <TreinoTab
            gpsHistory={gpsHistory}
            onSaveGpsActivity={handleSaveGpsActivity}
            onDeleteGpsActivity={handleDeleteGpsActivity}
            workoutSheets={workoutSheets}
            workoutHistory={workoutHistory}
            onAddSheet={handleAddWorkoutSheet}
            onRenameSheet={handleRenameWorkoutSheet}
            onDeleteSheet={handleDeleteWorkoutSheet}
            onAddExercise={handleAddExercise}
            onUpdateExercise={handleUpdateExercise}
            onDeleteExercise={handleDeleteExercise}
            onCompleteWorkout={handleCompleteWorkout}
            onDeleteWorkoutHistory={handleDeleteWorkoutHistory}
          />
        )}

        {activeTab === 'saude' && (
          <SaudeTab
            profile={healthProfile}
            onUpdateProfile={setHealthProfile}
            weightRecords={weightRecords}
            onAddWeightRecord={handleAddWeightRecord}
            onDeleteWeightRecord={handleDeleteWeightRecord}
            photoRecords={photoRecords}
            onAddPhotoRecord={handleAddPhotoRecord}
            onDeletePhotoRecord={handleDeletePhotoRecord}
            bpRecords={bpRecords}
            onAddBpRecord={handleAddBpRecord}
            onDeleteBpRecord={handleDeleteBpRecord}
            menstrualSettings={menstrualSettings}
            onUpdateMenstrualSettings={setMenstrualSettings}
            menstrualPeriods={menstrualPeriods}
            onAddMenstrualPeriod={handleAddMenstrualPeriod}
            onCloseMenstrualPeriod={handleCloseMenstrualPeriod}
            onDeleteMenstrualPeriod={handleDeleteMenstrualPeriod}
          />
        )}
      </main>

      {/* Rodapé fixo: faixa discreta de 50px para AdMob + barra de navegação inferior */}
      <div className="fixed right-0 bottom-0 left-0 z-40">
        <AdBannerSlot />
        <BottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />
      </div>
    </div>
  );
}
