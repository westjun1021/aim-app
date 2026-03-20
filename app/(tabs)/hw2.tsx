import React, { useState, useEffect, useCallback, memo } from 'react';
import { 
  View, Text, TextInput, StyleSheet, TouchableOpacity, Modal, 
  Switch, Keyboard, Alert, SafeAreaView, LayoutAnimation, 
  Platform, UIManager, TouchableWithoutFeedback, FlatList 
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics'; // 사용자 터치 시 진동 효과

// Android 기기에서 부드러운 애니메이션(LayoutAnimation)을 사용하기 위한 필수 설정
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// 생성 가능한 컨트롤러 타입 10가지 정의
const CONTROLLER_TYPES = [
  'SWITCH', 'SLIDER', 'COUNTER', 'CHECKBOX', 'RATING', 
  'SEGMENT', 'THERMOSTAT', 'VOLUME', 'TOGGLE_BTN', 'VOTE'
];

// 사용자에게 보여줄 이름 (UI 드롭다운용)
const TYPE_LABELS: any = {
  SHUFFLE: '랜덤 셔플 (10종 모두 섞기)',
  SWITCH: '기본 스위치 (Switch)',
  SLIDER: '슬라이더 (0~100)',
  COUNTER: '카운터 (+ / -)',
  CHECKBOX: '체크박스 (Check)',
  RATING: '별점 (1~5 Stars)',
  SEGMENT: '3단 기어 (Low/Mid/High)',
  THERMOSTAT: '온도 조절기 (16~30°C)',
  VOLUME: '볼륨 게이지 (1~5 칸)',
  TOGGLE_BTN: '파워 버튼 (On/Off)',
  VOTE: '투표 (Like/Dislike)'
};

// =========================================================================
//  개별 컨트롤러 컴포넌트 (성능 최적화: React.memo 사용)
//  스위치 하나 켤 때 전체가 다시 그려지는 것을 막아주는 마법의 기능입니다.
// =========================================================================
const ControllerItem = memo(({ ctrl, onUpdate, onDelete }: any) => {
  // value가 0보다 크거나(일반), 투표용일 때 0이 아니면 "켜진 상태"로 간주
  const isActive = ctrl.type === 'VOTE' ? ctrl.value !== 0 : ctrl.value > 0;

  // 값 변경 시 진동을 울리고 메인 상태를 업데이트
  const handleUpdate = (newVal: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); // '틱' 하는 진동
    onUpdate(ctrl.id, newVal);
  };

  // 타입에 따라 UI를 다르게 그려주는 핵심 함수
  const renderUI = () => {
    switch (ctrl.type) {
      case 'SWITCH': //  기본 스위치
        return (
          <Switch value={ctrl.value === 1} onValueChange={(v) => handleUpdate(v ? 1 : 0)} trackColor={{ false: '#d3d3d3', true: '#007AFF' }} />
        );
      case 'SLIDER': // 슬라이더
        return (
          <View style={{ width: 130 }}>
            <Text style={{ textAlign: 'center', fontSize: 12, color: '#666' }}>{Math.round(ctrl.value)}%</Text>
            <Slider style={{ width: '100%', height: 30 }} minimumValue={0} maximumValue={100} value={ctrl.value} onValueChange={handleUpdate} minimumTrackTintColor="#007AFF" />
          </View>
        );
      case 'COUNTER': // 카운터
        return (
          <View style={styles.flexRow}>
            <TouchableOpacity style={styles.iconBtn} onPress={() => handleUpdate(Math.max(0, ctrl.value - 1))}><Ionicons name="remove-circle-outline" size={28} color="#FF3B30" /></TouchableOpacity>
            <Text style={styles.counterText}>{ctrl.value}</Text>
            <TouchableOpacity style={styles.iconBtn} onPress={() => handleUpdate(ctrl.value + 1)}><Ionicons name="add-circle-outline" size={28} color="#34C759" /></TouchableOpacity>
          </View>
        );
      case 'CHECKBOX': // 체크박스
        return (
          <TouchableOpacity onPress={() => handleUpdate(ctrl.value === 1 ? 0 : 1)}>
            <Ionicons name={ctrl.value === 1 ? "checkbox" : "square-outline"} size={32} color={ctrl.value === 1 ? "#007AFF" : "#aaa"} />
          </TouchableOpacity>
        );
      case 'RATING': // 별점
        return (
          <View style={styles.flexRow}>
            {[1, 2, 3, 4, 5].map(star => (
              <TouchableOpacity key={star} onPress={() => handleUpdate(star)}>
                <Ionicons name={ctrl.value >= star ? "star" : "star-outline"} size={24} color="#FFCC00" />
              </TouchableOpacity>
            ))}
          </View>
        );
      case 'SEGMENT': // 3단 기어
        return (
          <View style={styles.segmentBox}>
            {['L', 'M', 'H'].map((lvl, idx) => (
              <TouchableOpacity key={lvl} onPress={() => handleUpdate(idx + 1)} style={[styles.segmentBtn, ctrl.value === idx + 1 && styles.segmentActive]}>
                <Text style={{ color: ctrl.value === idx + 1 ? '#fff' : '#666', fontWeight: 'bold' }}>{lvl}</Text>
              </TouchableOpacity>
            ))}
          </View>
        );
      case 'THERMOSTAT': // 온도 조절
        const temp = ctrl.value === 0 ? 16 : ctrl.value; // 기본값 16도 설정
        return (
          <View style={styles.flexRow}>
            <TouchableOpacity onPress={() => handleUpdate(Math.max(16, temp - 1))}><Ionicons name="caret-down" size={24} color="#007AFF" /></TouchableOpacity>
            <Text style={{ fontSize: 18, fontWeight: 'bold', marginHorizontal: 8 }}>{temp}°C</Text>
            <TouchableOpacity onPress={() => handleUpdate(Math.min(30, temp + 1))}><Ionicons name="caret-up" size={24} color="#FF3B30" /></TouchableOpacity>
          </View>
        );
      case 'VOLUME': // 볼륨 바
        return (
          <View style={styles.flexRow}>
            {[1, 2, 3, 4, 5].map(bar => (
              <TouchableOpacity key={bar} onPress={() => handleUpdate(bar)} style={[styles.volumeBar, { height: 10 + bar * 4, backgroundColor: ctrl.value >= bar ? '#34C759' : '#e0e0e0' }]} />
            ))}
          </View>
        );
      case 'TOGGLE_BTN': // 파워 버튼
        return (
          <TouchableOpacity onPress={() => handleUpdate(ctrl.value === 1 ? 0 : 1)} style={[styles.powerBtn, ctrl.value === 1 && { backgroundColor: '#FF3B30' }]}>
            <Text style={{ color: '#fff', fontWeight: 'bold' }}>{ctrl.value === 1 ? 'POWER OFF' : 'POWER ON'}</Text>
          </TouchableOpacity>
        );
      case 'VOTE': // 👍👎 좋아요/싫어요
        return (
          <View style={styles.flexRow}>
            <TouchableOpacity onPress={() => handleUpdate(1)} style={{ marginRight: 10 }}>
              <Ionicons name={ctrl.value === 1 ? "thumbs-up" : "thumbs-up-outline"} size={26} color={ctrl.value === 1 ? "#007AFF" : "#888"} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleUpdate(-1)}>
              <Ionicons name={ctrl.value === -1 ? "thumbs-down" : "thumbs-down-outline"} size={26} color={ctrl.value === -1 ? "#FF3B30" : "#888"} />
            </TouchableOpacity>
          </View>
        );
      default: return <Text>Unknown</Text>;
    }
  };

  return (
    // 카드를 꾹 누르면 삭제 함수(onDelete) 호출
    <TouchableOpacity onLongPress={() => onDelete(ctrl.id)} delayLongPress={400} activeOpacity={0.9} style={[styles.card, isActive && styles.cardActive]}>
      <View>
        <Text style={[styles.cardTitle, isActive && { color: '#007AFF' }]}>Unit #{ctrl.id}</Text>
        <Text style={styles.cardSubtitle}>{TYPE_LABELS[ctrl.type]}</Text>
      </View>
      {renderUI()}
    </TouchableOpacity>
  );
});

// =========================================================================
// 메인 앱 화면 컴포넌트
// =========================================================================
export default function AssignmentScreen() {
  // 상태(State) 관리
  const [input, setInput] = useState(''); // 숫자 입력창 값
  const [selectedType, setSelectedType] = useState('SHUFFLE'); // 드롭다운 선택값
  const [isDropdownVisible, setDropdownVisible] = useState(false); // 드롭다운 모달 표시 여부
  
  const [isModalVisible, setModalVisible] = useState(false); // 컨트롤러 새 창 표시 여부
  const [controllers, setControllers] = useState<any[]>([]); // 생성된 컨트롤러 배열
  const [filter, setFilter] = useState<'ALL' | 'ON' | 'OFF'>('ALL'); // 탭 필터 상태

  // 앱이 처음 켜질 때 저장된 데이터 불러오기
  useEffect(() => {
    AsyncStorage.getItem('pro_controllers').then(saved => {
      if (saved) setControllers(JSON.parse(saved));
    });
  }, []);

  // 컨트롤러 배열이 바뀔 때마다 자동으로 로컬 저장소에 백업
  useEffect(() => {
    AsyncStorage.setItem('pro_controllers', JSON.stringify(controllers));
  }, [controllers]);

  const animate = () => LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

  // 컨트롤러 대량 생성 로직
  const generateControllers = () => {
    Keyboard.dismiss();
    const n = parseInt(input);
    if (isNaN(n) || n <= 0) return Alert.alert('알림', '1 이상의 숫자를 입력해주세요.');
    if (n > 200) return Alert.alert('주의', '200개까지만 생성 가능합니다.');

    const newControllers = Array.from({ length: n }, (_, index) => {
      // 선택한 타입이 SHUFFLE이면 랜덤, 아니면 선택한 타입으로 고정
      const finalType = selectedType === 'SHUFFLE' 
        ? CONTROLLER_TYPES[Math.floor(Math.random() * CONTROLLER_TYPES.length)]
        : selectedType;

      // 컨트롤러 타입별 초기값 세팅
      let initialValue = 0;
      if (finalType === 'SLIDER') initialValue = 50;
      if (finalType === 'THERMOSTAT') initialValue = 16;
      if (finalType === 'VOTE') initialValue = 0;

      return { id: index + 1, type: finalType, value: initialValue };
    });

    animate();
    setControllers(newControllers);
    setModalVisible(true);
  };

  // 컨트롤러 값 업데이트 (useCallback으로 최적화 필수!)
  const updateValue = useCallback((id: number, newValue: number) => {
    setControllers(prev => prev.map(c => c.id === id ? { ...c, value: newValue } : c));
  }, []);

  // 개별 삭제 로직
  const deleteController = useCallback((id: number) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); // 경고 진동
    Alert.alert("삭제", "이 컨트롤러를 삭제할까요?", [
      { text: "취소", style: "cancel" },
      { text: "삭제", style: "destructive", onPress: () => { animate(); setControllers(prev => prev.filter(c => c.id !== id)); } }
    ]);
  }, []);

  // 전체 전원 차단 (초기화)
  const resetAll = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); // 성공 진동
    animate();
    setControllers(prev => prev.map(c => ({ ...c, value: c.type === 'SLIDER' ? 0 : (c.type === 'THERMOSTAT' ? 16 : 0) })));
  };

  // 통계 및 파생 상태 계산
  const activeCount = controllers.filter(c => c.type === 'VOTE' ? c.value !== 0 : c.value > 0).length;
  const progressPercent = controllers.length ? (activeCount / controllers.length) * 100 : 0;
  
  // 필터 버튼에 따라 보여줄 데이터 거르기
  const filteredData = controllers.filter(c => {
    const isOn = c.type === 'VOTE' ? c.value !== 0 : c.value > 0;
    if (filter === 'ON') return isOn;
    if (filter === 'OFF') return !isOn;
    return true; 
  });

  return (
    // 화면 빈 공간 터치 시 가상 키보드 숨기기
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView style={styles.container}>
        
        {/* ================= 메인 화면 ================= */}
        <View style={styles.mainContent}>
          <Text style={styles.title}>컨트롤러 생성기</Text>
          <Text style={{ color: '#666', marginBottom: 20 }}>10종의 다형성 컨트롤러 생성!</Text>

          {/* 커스텀 드롭박스 버튼 */}
          <TouchableOpacity style={styles.dropdownBtn} onPress={() => setDropdownVisible(true)}>
            <Text style={styles.dropdownText}>{TYPE_LABELS[selectedType]}</Text>
            <Ionicons name="chevron-down" size={20} color="#666" />
          </TouchableOpacity>

          <TextInput style={styles.input} value={input} onChangeText={setInput} placeholder="생성할 개수 입력" keyboardType="numeric" />
          <TouchableOpacity style={styles.createButton} onPress={generateControllers}>
            <Text style={styles.createButtonText}>생성</Text>
          </TouchableOpacity>
        </View>

        {/* ================= 드롭박스 창 (Modal) ================= */}
        <Modal visible={isDropdownVisible} transparent animationType="fade">
          <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setDropdownVisible(false)}>
            <View style={styles.dropdownMenu}>
              <Text style={styles.dropdownTitle}>컨트롤러 종류 선택</Text>
              <FlatList
                data={['SHUFFLE', ...CONTROLLER_TYPES]}
                keyExtractor={(item) => item}
                renderItem={({ item }) => (
                  <TouchableOpacity 
                    style={[styles.dropdownItem, selectedType === item && { backgroundColor: '#e6f0ff' }]} 
                    onPress={() => { setSelectedType(item); setDropdownVisible(false); }}
                  >
                    <Text style={{ fontSize: 16, color: selectedType === item ? '#007AFF' : '#333', fontWeight: selectedType === item ? 'bold' : 'normal' }}>
                      {TYPE_LABELS[item]}
                    </Text>
                  </TouchableOpacity>
                )}
              />
            </View>
          </TouchableOpacity>
        </Modal>

        {/* ================= 컨트롤러 작동 창 (Modal) ================= */}
        <Modal visible={isModalVisible} animationType="slide" presentationStyle="pageSheet">
          <SafeAreaView style={styles.modalContainer}>
            
            {/* 상단 헤더 */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>System Control</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}><Text style={styles.closeButtonText}>닫기</Text></TouchableOpacity>
            </View>

            {/* 대시보드 (통계, 프로그레스바, 일괄 제어) */}
            <View style={styles.dashboard}>
              <Text style={styles.dashboardText}>가동률 ({activeCount} / {controllers.length})</Text>
              
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
              </View>
              
              <TouchableOpacity style={styles.redBtn} onPress={resetAll}>
                <Text style={styles.btnText}>전체 전원 차단</Text>
              </TouchableOpacity>
              
              {/* 필터 탭 (ALL, ON, OFF) */}
              <View style={styles.filterRow}>
                {['ALL', 'ON', 'OFF'].map(f => (
                  <TouchableOpacity key={f} onPress={() => setFilter(f as any)} style={[styles.filterButton, filter === f ? styles.filterActive : styles.filterInactive]}>
                    <Text style={{ color: filter === f ? '#fff' : '#555', fontWeight: 'bold' }}>{f}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/*FlatList (수백 개를 렌더링가능) */}
            <FlatList
              data={filteredData}
              keyExtractor={(item) => item.id.toString()}
              contentContainerStyle={{ paddingBottom: 40, paddingTop: 10 }}
              renderItem={({ item }) => (
                <ControllerItem ctrl={item} onUpdate={updateValue} onDelete={deleteController} />
              )}
              ListEmptyComponent={<Text style={styles.emptyText}>해당하는 장치가 없습니다.</Text>}
            />
          </SafeAreaView>
        </Modal>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}

// =========================================================================
// 스타일 시트 
// =========================================================================
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  mainContent: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 26, fontWeight: 'bold', color: '#333' },
  
  // 드롭박스 스타일
  dropdownBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', width: '75%', padding: 15, borderRadius: 12, borderWidth: 1, borderColor: '#ccc', marginBottom: 15 },
  dropdownText: { fontSize: 16, color: '#333', fontWeight: '500' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  dropdownMenu: { backgroundColor: '#fff', width: '80%', maxHeight: '60%', borderRadius: 15, padding: 20, overflow: 'hidden' },
  dropdownTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
  dropdownItem: { paddingVertical: 15, borderBottomWidth: 1, borderColor: '#eee', paddingHorizontal: 10, borderRadius: 8 },

  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 12, width: '75%', padding: 15, marginBottom: 20, textAlign: 'center', fontSize: 18, backgroundColor: '#fff' },
  createButton: { backgroundColor: '#007AFF', paddingVertical: 15, paddingHorizontal: 40, borderRadius: 12 },
  createButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },

  modalContainer: { flex: 1, backgroundColor: '#f9f9f9' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: 20, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#eee' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  closeButtonText: { color: '#007AFF', fontSize: 16, fontWeight: 'bold' },

  dashboard: { padding: 20, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#eee' },
  dashboardText: { fontSize: 15, color: '#444', fontWeight: 'bold' },
  progressBar: { height: 8, backgroundColor: '#e0e0e0', marginVertical: 15, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#007AFF' },
  redBtn: { backgroundColor: '#FF3B30', padding: 12, borderRadius: 8, alignItems: 'center', marginBottom: 15 },
  btnText: { color: '#fff', fontWeight: 'bold' },

  filterRow: { flexDirection: 'row', justifyContent: 'center', gap: 10 },
  filterButton: { paddingVertical: 8, paddingHorizontal: 20, borderRadius: 20 },
  filterActive: { backgroundColor: '#007AFF' },
  filterInactive: { backgroundColor: '#e5e5ea' },

  // 개별 카드 스타일
  card: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, marginHorizontal: 20, marginVertical: 6, backgroundColor: '#fff', borderRadius: 15, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 3 },
  cardActive: { backgroundColor: '#eef6ff', borderColor: '#cce5ff', borderWidth: 1 },
  cardTitle: { fontSize: 17, fontWeight: 'bold', color: '#444' },
  cardSubtitle: { fontSize: 12, color: '#888', marginTop: 4 },
  emptyText: { textAlign: 'center', marginTop: 40, color: '#999', fontSize: 16 },

  // 내부 컨트롤러 전용 UI 스타일 모음
  flexRow: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { padding: 5 },
  counterText: { fontSize: 18, fontWeight: 'bold', marginHorizontal: 15, minWidth: 25, textAlign: 'center' },
  segmentBox: { flexDirection: 'row', backgroundColor: '#eee', borderRadius: 8, overflow: 'hidden' },
  segmentBtn: { paddingVertical: 8, paddingHorizontal: 15 },
  segmentActive: { backgroundColor: '#007AFF' },
  volumeBar: { width: 8, borderRadius: 4, marginHorizontal: 3 },
  powerBtn: { backgroundColor: '#ccc', paddingVertical: 8, paddingHorizontal: 15, borderRadius: 20 }
});