import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';

import { t } from './i18n';
import { langganBahasa } from './services/bahasa';
import { authState, sudahLogin } from './services/auth';
import { W } from './theme';
import { T } from './ui';

export type RouteName =
  | 'splash'
  | 'bahasa'
  | 'login'
  | 'register'
  | 'salam'
  | 'survei'
  | 'anemia'
  | 'hasil'
  | 'telur'
  | 'home';

export interface RouteEntry {
  key: number;
  name: RouteName;
  params?: any;
}

interface PanelItem {
  key: number;
  node: ReactNode;
  closing: boolean;
}

interface Ctx {
  route: RouteEntry;
  versi: number;
  go: (name: RouteName, params?: any) => void;
  push: (name: RouteName, params?: any) => void;
  pop: () => void;
  canPop: () => boolean;
  bukaPanel: <T = any>(node: ReactNode) => Promise<T | undefined>;
  tutupPanel: <T = any>(value?: T) => void;
  showDialog: <T = any>(node: ReactNode) => Promise<T | undefined>;
  tutupDialog: <T = any>(value?: T) => void;
  showSnack: (teks: string) => void;
  adaOverlay: boolean;
}

const AppCtx = createContext<Ctx | null>(null);

export const useApp = (): Ctx => {
  const c = useContext(AppCtx);
  if (!c) throw new Error('AppCtx belum tersedia');
  return c;
};

const publik: RouteName[] = ['splash', 'bahasa', 'login', 'register'];

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const seq = useRef(0);
  const [stack, setStack] = useState<RouteEntry[]>([{ key: 0, name: 'splash' }]);
  const [versi, setVersi] = useState(0);
  const [panels, setPanels] = useState<PanelItem[]>([]);
  const [dialogs, setDialogs] = useState<PanelItem[]>([]);
  const [snack, setSnack] = useState<{ id: number; teks: string } | null>(null);
  const resolvesPanel = useRef<Record<number, (v: any) => void>>({});
  const resolvesDialog = useRef<Record<number, (v: any) => void>>({});
  const panelsRef = useRef<PanelItem[]>([]);
  const dialogsRef = useRef<PanelItem[]>([]);
  const stackRef = useRef(stack);
  stackRef.current = stack;

  // Ganti bahasa = seluruh pohon dibangun ulang di halaman yang sama
  useEffect(() => {
    return langganBahasa(() => setVersi((v) => v + 1));
  }, []);

  const valid = useCallback((name: RouteName): RouteName => {
    if (publik.includes(name)) return name;
    if (!sudahLogin()) return 'login';
    if (name === 'home' && authState.user?.sudahSurvei === false) return 'salam';
    return name;
  }, []);

  const go = useCallback(
    (name: RouteName, params?: any) => {
      const target = valid(name);
      setStack([{ key: ++seq.current, name: target, params }]);
    },
    [valid],
  );

  const push = useCallback(
    (name: RouteName, params?: any) => {
      const target = valid(name);
      setStack((s) => [...s, { key: ++seq.current, name: target, params }]);
    },
    [valid],
  );

  const pop = useCallback(() => {
    setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));
  }, []);

  const canPop = useCallback(() => stackRef.current.length > 1, []);

  const bukaPanel = useCallback(<T,>(node: ReactNode) => {
    const key = ++seq.current;
    const p = new Promise<T | undefined>((resolve) => {
      resolvesPanel.current[key] = resolve;
    });
    const next = [...panelsRef.current, { key, node, closing: false }];
    panelsRef.current = next;
    setPanels(next);
    return p;
  }, []);

  const tutupPanel = useCallback(<T,>(value?: T) => {
    const top = [...panelsRef.current].reverse().find((x) => !x.closing);
    if (!top) return;
    resolvesPanel.current[top.key]?.(value);
    delete resolvesPanel.current[top.key];
    const next = panelsRef.current.map((x) => (x.key === top.key ? { ...x, closing: true } : x));
    panelsRef.current = next;
    setPanels(next);
  }, []);

  const showDialog = useCallback(<T,>(node: ReactNode) => {
    const key = ++seq.current;
    const p = new Promise<T | undefined>((resolve) => {
      resolvesDialog.current[key] = resolve;
    });
    const next = [...dialogsRef.current, { key, node, closing: false }];
    dialogsRef.current = next;
    setDialogs(next);
    return p;
  }, []);

  const tutupDialog = useCallback(<T,>(value?: T) => {
    const top = [...dialogsRef.current].reverse().find((x) => !x.closing);
    if (!top) return;
    resolvesDialog.current[top.key]?.(value);
    delete resolvesDialog.current[top.key];
    const next = dialogsRef.current.map((x) => (x.key === top.key ? { ...x, closing: true } : x));
    dialogsRef.current = next;
    setDialogs(next);
  }, []);

  const snackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showSnack = useCallback((teks: string) => {
    if (snackTimer.current) clearTimeout(snackTimer.current);
    setSnack({ id: Date.now() + Math.random(), teks });
    snackTimer.current = setTimeout(() => setSnack(null), 4000);
  }, []);

  // Tombol back Android: tutup overlay dulu, lalu pop route
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (dialogsRef.current.some((x) => !x.closing)) {
        tutupDialog();
        return true;
      }
      if (panelsRef.current.some((x) => !x.closing)) {
        tutupPanel();
        return true;
      }
      if (stackRef.current.length > 1) {
        pop();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [pop, tutupDialog, tutupPanel]);

  const value = useMemo<Ctx>(
    () => ({
      route: stack[stack.length - 1],
      versi,
      go,
      push,
      pop,
      canPop,
      bukaPanel,
      tutupPanel,
      showDialog,
      tutupDialog,
      showSnack,
      adaOverlay: panels.length > 0 || dialogs.length > 0,
    }),
    [stack, versi, go, push, pop, canPop, bukaPanel, tutupPanel, showDialog, tutupDialog, showSnack, panels.length, dialogs.length],
  );

  const onPanelClosed = useCallback((key: number) => {
    const next = panelsRef.current.filter((x) => x.key !== key);
    panelsRef.current = next;
    setPanels(next);
  }, []);

  const onDialogClosed = useCallback((key: number) => {
    const next = dialogsRef.current.filter((x) => x.key !== key);
    dialogsRef.current = next;
    setDialogs(next);
  }, []);

  return (
    <AppCtx.Provider value={value}>
      <View style={{ flex: 1, backgroundColor: W.krem }}>
        {children}
        {panels.map((p) => (
          <PanelHost key={p.key} item={p} onClosed={onPanelClosed} />
        ))}
        {dialogs.map((d) => (
          <DialogHost key={d.key} item={d} onClosed={onDialogClosed} />
        ))}
        {snack ? <Snack key={snack.id} teks={snack.teks} /> : null}
      </View>
    </AppCtx.Provider>
  );
};

// Panel geser-dari-bawah: backdrop gelap + lembar naik 280ms, tutup 220ms
const PanelHost = ({ item, onClosed }: { item: PanelItem; onClosed: (key: number) => void }) => {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, {
      toValue: item.closing ? 0 : 1,
      duration: item.closing ? 220 : 280,
      easing: item.closing ? Easing.in(Easing.cubic) : Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (item.closing && finished) onClosed(item.key);
    });
  }, [item.closing]);

  const { tutupPanel } = useApp();
  return (
    <KeyboardAvoidingView
      style={[StyleSheet.absoluteFill, { zIndex: 20 }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      pointerEvents="box-none"
    >
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: anim, backgroundColor: 'rgba(0,0,0,0.38)' }]}>
        <Pressable style={{ flex: 1 }} onPress={() => tutupPanel()} />
      </Animated.View>
      <View style={{ flex: 1 }} pointerEvents="box-none">
        <Animated.View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            transform: [
              {
                translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [900, 0] }),
              },
            ],
          }}
        >
          {item.node}
        </Animated.View>
      </View>
    </KeyboardAvoidingView>
  );
};

const DialogHost = ({ item, onClosed }: { item: PanelItem; onClosed: (key: number) => void }) => {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, {
      toValue: item.closing ? 0 : 1,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (item.closing && finished) onClosed(item.key);
    });
  }, [item.closing]);
  const { tutupDialog } = useApp();
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 30, alignItems: 'center', justifyContent: 'center' }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: anim, backgroundColor: 'rgba(0,0,0,0.45)' }]}>
        <Pressable style={{ flex: 1 }} onPress={() => tutupDialog()} />
      </Animated.View>
      <Animated.View
        style={{
          maxWidth: 360,
          width: '86%',
          opacity: anim,
          transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] }) }],
        }}
      >
        {item.node}
      </Animated.View>
    </View>
  );
};

const Snack = ({ teks }: { teks: string }) => {
  const top = (StatusBar.currentHeight ?? 0) + 10;
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
  }, [anim]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top,
        left: 16,
        right: 16,
        zIndex: 50,
        opacity: anim,
        transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-16, 0] }) }],
      }}
    >
      <View style={{ backgroundColor: '#322F35', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 12, alignSelf: 'center', maxWidth: 420 }}>
        <T style={{ color: '#F5EFF7', fontSize: 13 }}>{teks}</T>
      </View>
    </Animated.View>
  );
};

// Kotak dialog putih (M3) dengan ikon/emoji, judul, isi, dan aksi
export const KotakDialog = ({
  ikon,
  judul,
  isi,
  aksi,
}: {
  ikon?: string;
  judul?: string;
  isi?: string;
  aksi: { teks: string; onTap: () => void; utama?: boolean }[];
}) => (
  <View style={{ backgroundColor: W.m3Dialog, borderRadius: 28, padding: 24 }}>
    {ikon ? <T style={{ fontSize: 36, textAlign: 'center', marginBottom: 8 }}>{ikon}</T> : null}
    {judul ? (
      <T style={{ fontSize: 22, fontWeight: '600', color: W.m3Teks, textAlign: ikon ? 'center' : 'left', marginBottom: 10 }}>
        {judul}
      </T>
    ) : null}
    {isi ? (
      <T style={{ fontSize: 14, color: '#49454F', textAlign: ikon ? 'center' : 'left', lineHeight: 20 }}>
        {isi}
      </T>
    ) : null}
    <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 20, flexWrap: 'wrap' }}>
      {aksi.map((a, i) => (
        <Pressable
          key={i}
          onPress={a.onTap}
          style={({ pressed }) => ({ paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, marginLeft: 6, opacity: pressed ? 0.6 : 1 })}
        >
          <T style={{ color: W.m3Primary, fontWeight: '700', fontSize: 14 }}>{a.teks}</T>
        </Pressable>
      ))}
    </View>
  </View>
);

export { t };
