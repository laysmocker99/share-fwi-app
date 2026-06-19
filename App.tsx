import React, { useState, useEffect, useRef } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  ScrollView, 
  TextInput, 
  Image, 
  Modal, 
  Alert, 
  SafeAreaView, 
  StatusBar,
  Dimensions,
  Animated,
  ActivityIndicator,
  Switch
} from 'react-native';
import { Camera, CameraView } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from './supabaseClient';

// --- TYPES ---
interface Profile {
  id: string;
  username: string;
  avatar_url: string;
  generosity_score: number;
  streak_days: number;
  location: string;
}

interface Product {
  id: string;
  title: string;
  quantity: string;
  owner_name: string;
  distance: number;
  image_url: string;
  type: 'graines' | 'produits';
  bio: boolean;
  description: string;
  coords_x: number;
  coords_y: number;
}

interface Plant {
  id: string;
  name: string;
  location: string;
  humidity: number;
  image_url: string;
  status: string;
  icon: string;
  schedule: string;
  needs_water: boolean;
}

interface Diagnostic {
  id: string;
  plant_name: string;
  date_label: string;
  image_url: string;
  status: string;
  badge_class: string;
  icon: string;
  details: string;
}

interface HistoryItem {
  id: string;
  title: string;
  date_label: string;
  details: string;
  icon: string;
  color_class: string;
}

// --- THÈME ANTILLES NATURE TECH ---
const THEME = {
  colors: {
    primary: '#154212',
    primaryContainer: '#2D5A27',
    onPrimary: '#ffffff',
    primaryFixed: '#BCF0AE',
    secondary: '#7c5800',
    secondaryContainer: '#FEB700',
    onSecondaryContainer: '#6B4B00',
    secondaryFixed: '#FFDEA8',
    background: '#FCF9F8',
    surface: '#ffffff',
    surfaceContainerLow: '#F6F3F2',
    surfaceContainer: '#F0EDED',
    text: '#1C1B1B',
    textSecondary: '#42493E',
    outline: '#72796E',
    outlineVariant: '#C2C9BB',
    error: '#BA1A1A',
    errorContainer: '#FFDAD6'
  },
  fonts: {
    regular: 'Plus Jakarta Sans',
    bold: 'Plus Jakarta Sans'
  }
};

const USER_ID = '00000000-0000-0000-0000-000000000001';

export default function App() {
  const [activeTab, setActiveTab] = useState<'market' | 'garden' | 'diagnostic' | 'share' | 'profile'>('market');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [plants, setPlants] = useState<Plant[]>([]);
  const [diagnostics, setDiagnostics] = useState<Diagnostic[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  
  // Loading states
  const [loading, setLoading] = useState(true);
  
  // Market search/filter
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | 'produits' | 'graines' | 'bio'>('all');
  
  // Garden modal
  const [addPlantModalVisible, setAddPlantModalVisible] = useState(false);
  const [newPlantName, setNewPlantName] = useState('');
  const [newPlantCategory, setNewPlantCategory] = useState("Plante d'intérieur");
  const [newPlantLocation, setNewPlantLocation] = useState('');
  
  // Share form states
  const [shareType, setShareType] = useState<'graines' | 'produits'>('graines');
  const [shareImage, setShareImage] = useState<string | null>(null);
  const [shareName, setShareName] = useState('');
  const [shareQuantity, setShareQuantity] = useState('');
  const [shareCondition, setShareCondition] = useState('Frais');
  const [shareDescription, setShareDescription] = useState('');
  const [shareBio, setShareBio] = useState(true);
  const [shareLocation, setShareLocation] = useState('Le Gosier');
  
  // AI Suggestions
  const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);
  const [suggestedData, setSuggestedData] = useState<any>(null);
  
  // Diagnostic state
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [isWebcamActive, setIsWebcamActive] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [torchActive, setTorchActive] = useState(false);
  
  // Animations
  const scanLineAnim = useRef(new Animated.Value(0)).current;
  
  // --- CARTE MAP CLICKS ---
  const mapWidth = Dimensions.get('window').width - 40;
  const mapHeight = 180;
  
  // Load data from Supabase
  useEffect(() => {
    fetchData();
    requestCameraPermission();
  }, []);
  
  const requestCameraPermission = async () => {
    const { status } = await Camera.requestCameraPermissionsAsync();
    setHasCameraPermission(status === 'granted');
  };
  
  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Profile
      let { data: profileData, error: profileErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', USER_ID)
        .single();
      
      if (profileData) setProfile(profileData);
      
      // 2. Products
      let { data: productsData } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });
      if (productsData) setProducts(productsData);
      
      // 3. Plants
      let { data: plantsData } = await supabase
        .from('plants')
        .select('*')
        .order('created_at', { ascending: true });
      if (plantsData) setPlants(plantsData);
      
      // 4. Diagnostics
      let { data: diagnosticsData } = await supabase
        .from('diagnostics')
        .select('*')
        .order('created_at', { ascending: false });
      if (diagnosticsData) setDiagnostics(diagnosticsData);
      
      // 5. History
      let { data: historyData } = await supabase
        .from('history')
        .select('*')
        .order('created_at', { ascending: false });
      if (historyData) setHistory(historyData);
      
    } catch (e) {
      console.error(e);
      Alert.alert('Erreur', 'Impossible de se connecter à Supabase.');
    } finally {
      setLoading(false);
    }
  };
  
  const updateScore = async (pointsToAdd: number) => {
    if (!profile) return;
    const newScore = profile.generosity_score + pointsToAdd;
    setProfile({ ...profile, generosity_score: newScore });
    
    await supabase
      .from('profiles')
      .update({ generosity_score: newScore })
      .eq('id', USER_ID);
  };
  
  // --- INTERACTIONS DU MARCHÉ ---
  const reserveProduct = async (product: Product) => {
    Alert.alert(
      'Réserver le produit',
      `Souhaitez-vous réserver "${product.title}" proposé par ${product.owner_name} ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        { 
          text: 'Réserver', 
          onPress: async () => {
            // Supprimer le produit
            await supabase.from('products').delete().eq('id', product.id);
            
            // Ajouter à l'historique
            const newHistoryItem = {
              owner_id: USER_ID,
              title: `Réservation : ${product.title}`,
              date_label: 'À l\'instant',
              details: `Réservé auprès de ${product.owner_name}`,
              icon: 'local_mall',
              color_class: 'text-secondary'
            };
            await supabase.from('history').insert([newHistoryItem]);
            
            // Notification et mise à jour
            Alert.alert('Succès !', `Félicitations, vous avez réservé : ${product.title}.`);
            fetchData();
          } 
        }
      ]
    );
  };
  
  // --- JARDIN (WATER & ADD) ---
  const waterPlant = async (plant: Plant) => {
    // Augmente l'humidité de la plante à 100%
    const updated = {
      humidity: 100,
      needs_water: false,
      status: 'Sain',
      schedule: 'Dans 5 jours'
    };
    
    await supabase.from('plants').update(updated).eq('id', plant.id);
    await updateScore(15);
    Alert.alert('Plante arrosée !', `"${plant.name}" est maintenant hydratée. (+15 pts de Générosité)`);
    fetchData();
  };
  
  const addPlant = async () => {
    if (!newPlantName || !newPlantLocation) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs.');
      return;
    }
    
    let img = 'assets/piment_vegetarien.png';
    if (newPlantName.toLowerCase().includes('monstera')) img = 'assets/monstera_deliciosa.png';
    if (newPlantName.toLowerCase().includes('tomate')) img = 'assets/tomates_cerises.png';
    
    const newPlantItem = {
      owner_id: USER_ID,
      name: newPlantName,
      location: `${newPlantCategory} • ${newPlantLocation}`,
      humidity: 80,
      image_url: img,
      status: 'Sain',
      icon: 'spa',
      schedule: 'Dans 4 jours',
      needs_water: false
    };
    
    await supabase.from('plants').insert([newPlantItem]);
    await updateScore(20);
    
    setAddPlantModalVisible(false);
    setNewPlantName('');
    setNewPlantLocation('');
    Alert.alert('Succès', `${newPlantName} a été ajoutée à votre jardin ! (+20 pts)`);
    fetchData();
  };
  
  // --- DIAGNOSTIC IA ---
  const startScanningAnimation = () => {
    scanLineAnim.setValue(0);
    Animated.loop(
      Animated.sequence([
        Animated.timing(scanLineAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true
        }),
        Animated.timing(scanLineAnim, {
          toValue: 0,
          duration: 1500,
          useNativeDriver: true
        })
      ])
    ).start();
  };
  
  const triggerDiagnosis = () => {
    setScanning(true);
    startScanningAnimation();
    
    setTimeout(async () => {
      setScanning(false);
      
      const plantNames = ['Monstera Deliciosa', 'Piment Antillais', 'Manguier Julie', 'Bananier Plantain', 'Gombo de Martinique'];
      const issues = [
        {
          status: 'Carence',
          badgeClass: 'bg-secondary-container text-on-secondary-container',
          icon: 'warning',
          details: 'Carence suspectée en Potassium (K). Brûlures marginales des feuilles et jaunissement des pointes. Solution : Apporter de la cendre de bois ou du purin de consoude.'
        },
        {
          status: 'Maladie',
          badgeClass: 'bg-red-100 text-red-800 border border-red-200',
          icon: 'bug_report',
          details: 'Attaque d\'Anthracnose (champignon noir fréquent aux Antilles). Taches sombres circulaires sur les fruits ou feuilles. Traitement : Pulvérisation de bouillie bordelaise.'
        },
        {
          status: 'Sain',
          badgeClass: 'bg-primary-fixed text-on-primary-fixed-variant',
          icon: 'check_circle',
          details: 'Plante saine. Aucun agent pathogène détecté. Maintenir un arrosage adapté au climat tropical humide.'
        }
      ];
      
      const chosenPlant = plantNames[Math.floor(Math.random() * plantNames.length)];
      const chosenIssue = issues[Math.floor(Math.random() * issues.length)];
      
      let img = 'assets/piment_vegetarien.png';
      if (chosenPlant.includes('Monstera')) img = 'assets/monstera_deliciosa.png';
      if (chosenPlant.includes('Manguier')) img = 'assets/mango_julie.png';
      if (chosenPlant.includes('Bananier')) img = 'assets/banane_plantain.png';
      
      const newDiag = {
        owner_id: USER_ID,
        plant_name: chosenPlant,
        date_label: 'À l\'instant',
        image_url: img,
        status: chosenIssue.status,
        badge_class: chosenIssue.badgeClass,
        icon: chosenIssue.icon,
        details: chosenIssue.details
      };
      
      await supabase.from('diagnostics').insert([newDiag]);
      await updateScore(30);
      
      Alert.alert(
        `Diagnostic IA : ${chosenPlant}`,
        `Statut : ${chosenIssue.status}\n\n${chosenIssue.details}`,
        [{ text: 'OK', onPress: () => fetchData() }]
      );
      
    }, 3000);
  };
  
  const selectLocalImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
    });
    
    if (!result.canceled) {
      setIsWebcamActive(false);
      showToast('Image importée. Prête pour analyse.');
    }
  };
  
  // --- PARTAGER FORMULAIRE ---
  const aiAutoSuggest = () => {
    if (!shareName) {
      Alert.alert('Saisie requise', 'Veuillez saisir un nom de plante.');
      return;
    }
    
    const db: any = {
      'mangue': {
        type: 'produits',
        condition: 'Mûr',
        description: 'Lot de magnifiques mangues de variété locale (Julie/Bassignac). Cueillies ce matin dans le verger familial. 100% Bio.'
      },
      'banane': {
        type: 'produits',
        condition: 'Frais',
        description: 'Régime de bananes plantains vertes fraîchement coupées du jardin. Idéal pour gratin ou bananes frites.'
      },
      'piment': {
        type: 'produits',
        condition: 'Frais',
        description: 'Piments végétariens récoltés aujourd\'hui. Très parfumés et doux, ils n\'arrachent pas.'
      },
      'gombo': {
        type: 'graines',
        condition: 'Sec',
        description: 'Sachet de graines de Gombo traditionnel pour potager tropical. Graines séchées à l\'ombre.'
      }
    };
    
    const term = shareName.toLowerCase();
    let found = false;
    for (let key in db) {
      if (term.includes(key)) {
        setSuggestedData(db[key]);
        setAiSuggestion(` IA Suggestion :\n- Type : ${db[key].type === 'graines' ? 'Graines' : 'Produit'}\n- État : ${db[key].condition}\n- Description : "${db[key].description}"`);
        found = true;
        break;
      }
    }
    
    if (!found) {
      const generic = {
        type: 'produits',
        condition: 'Frais',
        description: `Magnifiques récoltes de ${shareName} issues d'une culture éco-responsable locale au Gosier.`
      };
      setSuggestedData(generic);
      setAiSuggestion(` IA Suggestion :\n- Type : Produit\n- État : Frais\n- Description : "${generic.description}"`);
    }
  };
  
  const applyAiSuggestion = () => {
    if (suggestedData) {
      setShareType(suggestedData.type);
      setShareCondition(suggestedData.condition);
      setShareDescription(suggestedData.description);
    }
    setAiSuggestion(null);
    showToast('Suggestion IA appliquée !');
  };
  
  const uploadSharePhoto = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    
    if (!result.canceled) {
      setShareImage(result.assets[0].uri);
    }
  };
  
  const submitShare = async () => {
    if (!shareName || !shareQuantity || !shareDescription) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs obligatoires.');
      return;
    }
    
    let img = 'assets/piment_vegetarien.png';
    if (shareName.toLowerCase().includes('mangue')) img = 'assets/mango_julie.png';
    if (shareName.toLowerCase().includes('banane')) img = 'assets/banane_plantain.png';
    if (shareName.toLowerCase().includes('tomate')) img = 'assets/tomates_cerises.png';
    
    const newProduct = {
      title: shareName,
      quantity: `${shareQuantity} • ${shareCondition}`,
      owner_name: 'Moi (Jardinier)',
      distance: 0.1,
      image_url: shareImage || img,
      type: shareType,
      bio: shareBio,
      description: shareDescription,
      coords_x: 50,
      coords_y: 50
    };
    
    // Insérer produit
    await supabase.from('products').insert([newProduct]);
    
    // Insérer historique
    const newHist = {
      owner_id: USER_ID,
      title: shareName,
      date_label: 'À l\'instant',
      details: `Publié pour partage (${shareQuantity})`,
      icon: shareType === 'graines' ? 'potted_plant' : 'nutrition',
      color_class: 'text-primary'
    };
    await supabase.from('history').insert([newHist]);
    
    // Score + 100
    await updateScore(100);
    
    Alert.alert('Succès !', 'Votre récolte a été partagée sur le marché. (+100 pts de Générosité)');
    
    // Reset
    setShareName('');
    setShareQuantity('');
    setShareDescription('');
    setShareImage(null);
    
    fetchData();
    setActiveTab('market');
  };
  
  // Toast Helper
  const showToast = (text: string) => {
    Alert.alert('Info', text);
  };
  
  if (loading && !profile) {
    return (
      <View class="flex-1 items-center justify-center bg-white" style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={THEME.colors.primary} />
        <Text style={styles.loadingText}>Connexion au réseau Share Fwi...</Text>
      </View>
    );
  }
  
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      {/* --- TOP BAR --- */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.topBarBtn}>
          <Text style={styles.menuIcon}>menu</Text>
        </TouchableOpacity>
        <Text style={styles.logo}>Share Fwi</Text>
        <TouchableOpacity style={styles.avatarContainer} onPress={() => setActiveTab('profile')}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>J</Text>
          </View>
        </TouchableOpacity>
      </View>
      
      {/* --- CONTENT AREA --- */}
      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        {/* === TAB 1 : MARCHÉ === */}
        {activeTab === 'market' && (
          <View style={styles.tabView}>
            {/* SVG/Background Map */}
            <View style={styles.mapCard}>
              <Image source={require('./assets/map_martinique.png')} style={styles.mapImage} />
              <View style={styles.mapOverlay} />
              
              {/* Search input overlay */}
              <View style={styles.searchBar}>
                <Text style={styles.materialIconInput}>search</Text>
                <TextInput 
                  style={styles.searchInput} 
                  placeholder="Rechercher des fruits, légumes..."
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
              </View>
              
              {/* Active Pins */}
              {products
                .filter(p => p.title.toLowerCase().includes(searchQuery.toLowerCase()))
                .map((p, idx) => (
                  <TouchableOpacity 
                    key={p.id} 
                    style={[styles.mapPin, { top: `${p.coords_y}%`, left: `${p.coords_x}%` }]}
                    onPress={() => Alert.alert(p.title, `Proposé par ${p.owner_name} à ${p.distance} km`)}
                  >
                    <View style={styles.mapPinInner}>
                      <Text style={styles.pinIcon}>{p.type === 'graines' ? 'grass' : 'nutrition'}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
            </View>
            
            {/* Category chips */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsContainer}>
              <TouchableOpacity 
                style={[styles.chip, activeCategory === 'all' && styles.chipActive]} 
                onPress={() => setActiveCategory('all')}
              >
                <Text style={[styles.chipText, activeCategory === 'all' && styles.chipTextActive]}>Tous</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.chip, activeCategory === 'produits' && styles.chipActive]} 
                onPress={() => setActiveCategory('produits')}
              >
                <Text style={[styles.chipText, activeCategory === 'produits' && styles.chipTextActive]}>Fruits & Légumes</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.chip, activeCategory === 'graines' && styles.chipActive]} 
                onPress={() => setActiveCategory('graines')}
              >
                <Text style={[styles.chipText, activeCategory === 'graines' && styles.chipTextActive]}>Graines</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.chip, activeCategory === 'bio' && styles.chipActive]} 
                onPress={() => setActiveCategory('bio')}
              >
                <Text style={[styles.chipText, activeCategory === 'bio' && styles.chipTextActive]}>Bio</Text>
              </TouchableOpacity>
            </ScrollView>
            
            {/* Header listing */}
            <View style={styles.sectionHeader}>
              <h2 style={styles.sectionTitle}>Récoltes autour de vous</h2>
            </View>
            
            {/* Cards */}
            {products
              .filter(p => {
                if (activeCategory === 'produits') return p.type === 'produits';
                if (activeCategory === 'graines') return p.type === 'graines';
                if (activeCategory === 'bio') return p.bio === true;
                return true;
              })
              .filter(p => p.title.toLowerCase().includes(searchQuery.toLowerCase()))
              .map(p => (
                <View key={p.id} style={styles.productCard}>
                  <View style={styles.productImageContainer}>
                    <Image source={p.title.includes('Mangue') ? require('./assets/mango_julie.png') : require('./assets/banane_plantain.png')} style={styles.productImage} />
                    {p.bio && (
                      <View style={styles.bioBadge}>
                        <Text style={styles.bioText}>Bio</Text>
                      </View>
                    )}
                    <View style={styles.distanceBadge}>
                      <Text style={styles.distanceText}>📍 {p.distance} km</Text>
                    </View>
                  </View>
                  <View style={styles.productInfo}>
                    <Text style={styles.productTitle}>{p.title}</Text>
                    <Text style={styles.productOwner}>Proposé par {p.owner_name}</Text>
                    <Text style={styles.productDesc}>{p.description}</Text>
                    <View style={styles.productFooter}>
                      <Text style={styles.productQuantity}>{p.quantity}</Text>
                      <TouchableOpacity style={styles.reserveBtn} onPress={() => reserveProduct(p)}>
                        <Text style={styles.reserveBtnText}>Réserver</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))}
          </View>
        )}
        
        {/* === TAB 2 : JARDIN === */}
        {activeTab === 'garden' && (
          <View style={styles.tabView}>
            <View style={styles.gardenHeader}>
              <Text style={styles.sectionTitleBig}>Mon Jardin</Text>
              <TouchableOpacity style={styles.addPlantBtn} onPress={() => setAddPlantModalVisible(true)}>
                <Text style={styles.addPlantText}>+</Text>
              </TouchableOpacity>
            </View>
            
            {/* Calendar Ribbon (Simulated Days) */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.calendarRibbon}>
              <View style={styles.calendarDay}>
                <Text style={styles.dayName}>Dim</Text>
                <Text style={styles.dayNum}>10</Text>
              </View>
              <View style={styles.calendarDay}>
                <Text style={styles.dayName}>Lun</Text>
                <Text style={styles.dayNum}>11</Text>
              </View>
              <View style={[styles.calendarDay, styles.calendarDayActive]}>
                <Text style={[styles.dayName, styles.dayNameActive]}>Mar</Text>
                <Text style={[styles.dayNum, styles.dayNumActive]}>12</Text>
              </View>
              <View style={styles.calendarDay}>
                <Text style={styles.dayName}>Mer</Text>
                <Text style={styles.dayNum}>13</Text>
              </View>
              <View style={styles.calendarDay}>
                <Text style={styles.dayName}>Jeu</Text>
                <Text style={styles.dayNum}>14</Text>
              </View>
              <View style={styles.calendarDay}>
                <Text style={styles.dayName}>Ven</Text>
                <Text style={styles.dayNum}>15</Text>
              </View>
            </ScrollView>
            
            {/* Streak Widget */}
            <View style={styles.streakBanner}>
              <View style={styles.streakIconContainer}>
                <Text style={styles.streakEmoji}>🌱</Text>
              </View>
              <View style={styles.streakInfo}>
                <Text style={styles.streakTitle}>Série de {profile?.streak_days} jours !</Text>
                <Text style={styles.streakDesc}>Votre jardin s'épanouit ! Continuez à en prendre soin.</Text>
              </View>
            </View>
            
            {/* Plants Grid */}
            <Text style={styles.groupTitle}>Mes plantes à soigner</Text>
            {plants.map(plant => (
              <View key={plant.id} style={styles.plantCard}>
                <Image 
                  source={
                    plant.name.includes('Monstera') ? require('./assets/monstera_deliciosa.png') :
                    plant.name.includes('Tomate') ? require('./assets/tomates_cerises.png') :
                    require('./assets/piment_vegetarien.png')
                  } 
                  style={styles.plantImage} 
                />
                <View style={styles.plantInfo}>
                  <View style={styles.plantTitleRow}>
                    <Text style={styles.plantName}>{plant.name}</Text>
                    {plant.needs_water && (
                      <TouchableOpacity style={styles.waterQuickBtn} onPress={() => waterPlant(plant)}>
                        <Text style={styles.waterIconBtn}>water_drop</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  <Text style={styles.plantLocation}>{plant.location}</Text>
                  
                  {/* Moisture Progress Bar */}
                  <View style={styles.progressContainer}>
                    <View style={styles.progressLabelRow}>
                      <Text style={styles.progressLabel}>Humidité du sol</Text>
                      <Text style={styles.progressPercent}>{plant.humidity}%</Text>
                    </View>
                    <View style={styles.progressBarBg}>
                      <View 
                        style={[
                          styles.progressBarFill, 
                          { width: `${plant.humidity}%` },
                          plant.humidity <= 20 ? { backgroundColor: THEME.colors.secondaryContainer } : null
                        ]} 
                      />
                    </View>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
        
        {/* === TAB 3 : DIAGNOSTIC === */}
        {activeTab === 'diagnostic' && (
          <View style={styles.tabView}>
            <Text style={styles.sectionTitleBig}>Diagnostic IA</Text>
            <Text style={styles.sectionSub}>Identifiez maladies et parasites instantanément.</Text>
            
            {/* Viewfinder simulation */}
            <View style={styles.viewfinder}>
              {isWebcamActive && hasCameraPermission ? (
                <CameraView style={StyleSheet.absoluteFillObject} />
              ) : (
                <Image source={require('./assets/monstera_deliciosa.png')} style={styles.viewfinderPlaceholder} />
              )}
              
              {/* Laser Line */}
              {scanning && (
                <Animated.View 
                  style={[
                    styles.scanLine, 
                    { 
                      transform: [
                        { 
                          translateY: scanLineAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, 300]
                          }) 
                        }
                      ] 
                    }
                  ]} 
                />
              )}
              
              {/* Focus Corners */}
              <View style={styles.focusFrame}>
                <View style={styles.focusCenterDot} />
              </View>
              
              {/* LIVE Badge */}
              <View style={styles.liveBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>EN DIRECT</Text>
              </View>
              
              {/* Camera Switch */}
              <TouchableOpacity style={styles.cameraToggleBtn} onPress={() => setIsWebcamActive(!isWebcamActive)}>
                <Text style={styles.cameraToggleText}>📷</Text>
              </TouchableOpacity>
              
              {/* Shutter buttons */}
              <View style={styles.shutterRow}>
                <TouchableOpacity style={styles.sideShutterBtn} onPress={selectLocalImage}>
                  <Text style={styles.sideShutterText}>image</Text>
                </TouchableOpacity>
                
                <TouchableOpacity style={styles.mainShutterBtn} onPress={triggerDiagnosis}>
                  <View style={styles.mainShutterInner}>
                    <Text style={styles.mainShutterIcon}>document_scanner</Text>
                  </View>
                </TouchableOpacity>
                
                <TouchableOpacity style={styles.sideShutterBtn} onPress={toggleTorch}>
                  <Text style={[styles.sideShutterText, torchActive && { color: 'yellow' }]}>flash_on</Text>
                </TouchableOpacity>
              </View>
              
              {/* Loader mask */}
              {scanning && (
                <View style={styles.scannerOverlay}>
                  <ActivityIndicator size="large" color={THEME.colors.primaryFixed} />
                  <Text style={styles.scannerOverlayText}>Analyse IA en cours...</Text>
                </View>
              )}
            </View>
            
            {/* Diagnostics récents */}
            <Text style={styles.groupTitle}>Diagnostics Récents</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.recentDiagList}>
              {diagnostics.map(diag => (
                <TouchableOpacity 
                  key={diag.id} 
                  style={styles.diagItemCard}
                  onPress={() => Alert.alert(diag.plant_name, `Statut : ${diag.status}\n\n${diag.details}`)}
                >
                  <Image source={diag.plant_name.includes('Tomate') ? require('./assets/tomates_cerises.png') : require('./assets/monstera_deliciosa.png')} style={styles.diagItemImg} />
                  <View style={styles.diagItemBadge}>
                    <Text style={styles.diagItemBadgeText}>{diag.status}</Text>
                  </View>
                  <Text style={styles.diagItemTitle}>{diag.plant_name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
        
        {/* === TAB 4 : PARTAGER === */}
        {activeTab === 'share' && (
          <View style={styles.tabView}>
            <Text style={styles.sectionTitleBig}>Partager ma récolte</Text>
            <Text style={styles.sectionSub}>Offrez vos surplus ou échangez vos graines.</Text>
            
            {/* Toggle Graines vs Produits */}
            <View style={styles.shareToggleContainer}>
              <TouchableOpacity 
                style={[styles.shareToggleBtn, shareType === 'graines' && styles.shareToggleBtnActive]}
                onPress={() => setShareType('graines')}
              >
                <Text style={[styles.shareToggleText, shareType === 'graines' && styles.shareToggleTextActive]}>🌱 Graines</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.shareToggleBtn, shareType === 'produits' && styles.shareToggleBtnActive]}
                onPress={() => setShareType('produits')}
              >
                <Text style={[styles.shareToggleText, shareType === 'produits' && styles.shareToggleTextActive]}>🍎 Produits</Text>
              </TouchableOpacity>
            </View>
            
            {/* Image selection */}
            <TouchableOpacity style={styles.shareImageCard} onPress={uploadSharePhoto}>
              {shareImage ? (
                <Image source={{ uri: shareImage }} style={styles.shareImagePreview} />
              ) : (
                <View style={styles.shareImagePlaceholder}>
                  <Text style={styles.sharePhotoIcon}>add_a_photo</Text>
                  <Text style={styles.sharePhotoLabel}>Ajouter une photo de votre récolte</Text>
                </View>
              )}
            </TouchableOpacity>
            
            {/* Inputs */}
            <View style={styles.formContainer}>
              <View style={styles.formLabelRow}>
                <Text style={styles.formLabel}>Nom du produit / variété</Text>
                <TouchableOpacity onPress={aiAutoSuggest}>
                  <Text style={styles.aiSuggestBtn}>💡 IA Suggérer</Text>
                </TouchableOpacity>
              </View>
              <TextInput 
                style={styles.formInput} 
                placeholder="Ex: Mangues Julie, Graines de Gombo..."
                value={shareName}
                onChangeText={setShareName}
              />
              
              {/* AI suggestion overlay box */}
              {aiSuggestion && (
                <View style={styles.aiSuggestionBox}>
                  <Text style={styles.aiSuggestionTitle}>Proposition IA :</Text>
                  <Text style={styles.aiSuggestionBody}>{aiSuggestion}</Text>
                  <View style={styles.aiSuggestionFooter}>
                    <TouchableOpacity style={styles.applyBtn} onPress={applyAiSuggestion}>
                      <Text style={styles.applyBtnText}>Appliquer</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.ignoreBtn} onPress={() => setAiSuggestion(null)}>
                      <Text style={styles.ignoreBtnText}>Ignorer</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
              
              <View style={styles.formRow}>
                <View style={{ flex: 1, marginRight: 12 }}>
                  <Text style={styles.formLabel}>Quantité</Text>
                  <TextInput 
                    style={styles.formInput} 
                    placeholder="Ex: 5 pièces, 2 kg"
                    value={shareQuantity}
                    onChangeText={setShareQuantity}
                  />
                </View>
                <View style={{ width: 120 }}>
                  <Text style={styles.formLabel}>État</Text>
                  <TextInput 
                    style={styles.formInput} 
                    placeholder="Mûr, Sec, Frais"
                    value={shareCondition}
                    onChangeText={setShareCondition}
                  />
                </View>
              </View>
              
              <Text style={styles.formLabel}>Description & Conseils de culture</Text>
              <TextInput 
                style={[styles.formInput, styles.formTextarea]} 
                placeholder="Décrivez votre récolte..."
                multiline
                numberOfLines={3}
                value={shareDescription}
                onChangeText={setShareDescription}
              />
              
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Produit cultivé 100% Bio</Text>
                <Switch 
                  value={shareBio}
                  onValueChange={setShareBio}
                  trackColor={{ false: '#767577', true: THEME.colors.primaryFixed }}
                  thumbColor={shareBio ? THEME.colors.primary : '#f4f3f4'}
                />
              </View>
              
              <TouchableOpacity style={styles.submitBtn} onPress={submitShare}>
                <Text style={styles.submitBtnText}>Publier l'annonce</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        
        {/* === TAB 5 : PROFIL === */}
        {activeTab === 'profile' && (
          <View style={styles.tabView}>
            {/* Score Generosity Bento */}
            <View style={styles.scoreBento}>
              <View style={styles.profileAvatarLarge}>
                <Text style={styles.profileAvatarTextLarge}>J</Text>
              </View>
              <Text style={styles.scoreBentoTitle}>Mon Score de Générosité</Text>
              <Text style={styles.scoreBentoPoints}>{profile?.generosity_score} Points</Text>
              <Text style={styles.scoreBentoRank}>Top 5% des contributeurs cette saison</Text>
            </View>
            
            {/* Streak tree widget */}
            <View style={styles.streakTreeCard}>
              <Text style={styles.streakTreeTitle}>Arbre de Croissance</Text>
              <View style={styles.streakTreeRow}>
                <Text style={styles.treeEmoji}>🌳</Text>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.treeLabel}>Jeune Manguier ({profile?.streak_days} jours)</Text>
                  <Text style={styles.treeSub}>Encore 3 jours pour voir apparaître les premiers fruits.</Text>
                  <View style={styles.treeProgressBg}>
                    <View style={[styles.treeProgressFill, { width: `${(profile ? profile.streak_days / 15 : 0.5) * 100}%` }]} />
                  </View>
                </View>
              </View>
            </View>
            
            {/* History timeline list */}
            <Text style={styles.groupTitle}>Historique des dons</Text>
            {history.map(item => (
              <View key={item.id} style={styles.historyRow}>
                <View style={styles.historyDot}>
                  <Text style={styles.historyDotText}>📦</Text>
                </View>
                <View style={styles.historyContent}>
                  <View style={styles.historyHeader}>
                    <Text style={styles.historyTitle}>{item.title}</Text>
                    <Text style={styles.historyDate}>{item.date_label}</Text>
                  </View>
                  <Text style={styles.historyDetails}>{item.details}</Text>
                </View>
              </View>
            ))}
          </View>
        )}
        
      </ScrollView>
      
      {/* --- BOTTOM NAVBAR --- */}
      <View style={styles.navBar}>
        <TouchableOpacity 
          style={[styles.navBtn, activeTab === 'market' && styles.navBtnActive]} 
          onPress={() => switchTab('market')}
        >
          <Text style={[styles.navBtnIcon, activeTab === 'market' && styles.navBtnIconActive]}>map</Text>
          <Text style={[styles.navBtnText, activeTab === 'market' && styles.navBtnTextActive]}>Marché</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.navBtn, activeTab === 'garden' && styles.navBtnActive]} 
          onPress={() => switchTab('garden')}
        >
          <Text style={[styles.navBtnIcon, activeTab === 'garden' && styles.navBtnIconActive]}>potted_plant</Text>
          <Text style={[styles.navBtnText, activeTab === 'garden' && styles.navBtnTextActive]}>Jardin</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.navBtn, activeTab === 'diagnostic' && styles.navBtnActive]} 
          onPress={() => switchTab('diagnostic')}
        >
          <Text style={[styles.navBtnIcon, activeTab === 'diagnostic' && styles.navBtnIconActive]}>shutter_speed</Text>
          <Text style={[styles.navBtnText, activeTab === 'diagnostic' && styles.navBtnTextActive]}>Diagnostic</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.navBtn, activeTab === 'share' && styles.navBtnActive]} 
          onPress={() => switchTab('share')}
        >
          <Text style={[styles.navBtnIcon, activeTab === 'share' && styles.navBtnIconActive]}>volunteer_activism</Text>
          <Text style={[styles.navBtnText, activeTab === 'share' && styles.navBtnTextActive]}>Partager</Text>
        </TouchableOpacity>
      </View>
      
      {/* Add Plant Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={addPlantModalVisible}
        onRequestClose={() => setAddPlantModalVisible(false)}
      >
        <View style={styles.modalCenteredView}>
          <View style={styles.modalView}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Ajouter à mon Jardin</Text>
              <TouchableOpacity onPress={() => setAddPlantModalVisible(false)}>
                <Text style={styles.modalCloseText}>✖</Text>
              </TouchableOpacity>
            </View>
            
            <Text style={styles.formLabel}>Nom de la plante / variété</Text>
            <TextInput 
              style={styles.formInput} 
              placeholder="Ex: Monstera Deliciosa..."
              value={newPlantName}
              onChangeText={setNewPlantName}
            />
            
            <Text style={styles.formLabel}>Catégorie</Text>
            <TextInput 
              style={styles.formInput} 
              placeholder="Plante d'intérieur, Potager, etc."
              value={newPlantCategory}
              onChangeText={setNewPlantCategory}
            />
            
            <Text style={styles.formLabel}>Emplacement</Text>
            <TextInput 
              style={styles.formInput} 
              placeholder="Ex: Salon, Balcon Sud..."
              value={newPlantLocation}
              onChangeText={setNewPlantLocation}
            />
            
            <TouchableOpacity style={styles.submitBtn} onPress={addPlant}>
              <Text style={styles.submitBtnText}>Enregistrer la plante</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      
    </SafeAreaView>
  );
}

// --- CONFIGURATION STYLESHEET (REACT NATIVE) ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff'
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: THEME.colors.primary,
    fontWeight: 'bold'
  },
  scrollContent: {
    paddingBottom: 100,
  },
  topBar: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0'
  },
  topBarBtn: {
    padding: 4
  },
  menuIcon: {
    fontFamily: 'Material Icons',
    fontSize: 24,
    color: THEME.colors.primary
  },
  logo: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -1,
    color: THEME.colors.primary
  },
  avatarContainer: {
    padding: 2
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: THEME.colors.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center'
  },
  avatarText: {
    color: THEME.colors.primary,
    fontWeight: 'bold',
    fontSize: 14
  },
  tabView: {
    padding: 16
  },
  
  // MARCHÉ STYLES
  mapCard: {
    height: 220,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: THEME.colors.surfaceContainer,
    marginBottom: 16,
    elevation: 2
  },
  mapImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover'
  },
  mapOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(21, 66, 18, 0.08)'
  },
  searchBar: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    elevation: 4
  },
  materialIconInput: {
    fontFamily: 'Material Icons',
    fontSize: 20,
    color: THEME.colors.textSecondary,
    marginRight: 8
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: THEME.colors.text
  },
  mapPin: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4
  },
  mapPinInner: {
    alignItems: 'center',
    justifyContent: 'center'
  },
  pinIcon: {
    fontFamily: 'Material Icons',
    fontSize: 14,
    color: '#ffffff'
  },
  chipsContainer: {
    flexDirection: 'row',
    marginBottom: 16
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: THEME.colors.surfaceContainer,
    marginRight: 8
  },
  chipActive: {
    backgroundColor: THEME.colors.primary
  },
  chipText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: THEME.colors.textSecondary
  },
  chipTextActive: {
    color: '#ffffff'
  },
  sectionHeader: {
    marginBottom: 12
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: THEME.colors.text
  },
  sectionTitleBig: {
    fontSize: 24,
    fontWeight: '900',
    color: THEME.colors.text,
    letterSpacing: -0.5
  },
  sectionSub: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 2,
    marginBottom: 12
  },
  productCard: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    elevation: 1
  },
  productImageContainer: {
    height: 160,
    position: 'relative'
  },
  productImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover'
  },
  bioBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: THEME.colors.secondaryContainer,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12
  },
  bioText: {
    color: THEME.colors.onSecondaryContainer,
    fontSize: 10,
    fontWeight: 'bold'
  },
  distanceBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12
  },
  distanceText: {
    color: THEME.colors.primary,
    fontSize: 10,
    fontWeight: 'bold'
  },
  productInfo: {
    padding: 16
  },
  productTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: THEME.colors.text
  },
  productOwner: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 2
  },
  productDesc: {
    fontSize: 13,
    color: '#666',
    marginTop: 8
  },
  productFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f5f5f5'
  },
  productQuantity: {
    fontSize: 13,
    color: THEME.colors.outline,
    fontWeight: '600'
  },
  reserveBtn: {
    backgroundColor: THEME.colors.secondaryContainer,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20
  },
  reserveBtnText: {
    color: THEME.colors.onSecondaryContainer,
    fontSize: 12,
    fontWeight: 'bold'
  },
  
  // JARDIN STYLES
  gardenHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  addPlantBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center'
  },
  addPlantText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold'
  },
  calendarRibbon: {
    flexDirection: 'row',
    marginBottom: 16
  },
  calendarDay: {
    width: 54,
    height: 64,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e5e5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8
  },
  calendarDayActive: {
    backgroundColor: THEME.colors.primary,
    borderColor: THEME.colors.primary
  },
  dayName: {
    fontSize: 9,
    color: THEME.colors.textSecondary,
    textTransform: 'uppercase'
  },
  dayNameActive: {
    color: '#ffffff'
  },
  dayNum: {
    fontSize: 14,
    fontWeight: 'bold',
    color: THEME.colors.text,
    marginTop: 2
  },
  dayNumActive: {
    color: '#ffffff'
  },
  streakBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(21, 66, 18, 0.05)',
    borderWidth: 1,
    borderColor: THEME.colors.primaryFixed,
    borderRadius: 20,
    padding: 12,
    marginBottom: 16
  },
  streakIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: THEME.colors.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center'
  },
  streakEmoji: {
    fontSize: 22
  },
  streakInfo: {
    marginLeft: 12,
    flex: 1
  },
  streakTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: THEME.colors.primary
  },
  streakDesc: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 1
  },
  groupTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: THEME.colors.textSecondary,
    marginBottom: 12
  },
  plantCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    overflow: 'hidden',
    flexDirection: 'row',
    padding: 12,
    marginBottom: 12
  },
  plantImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
    resizeMode: 'cover'
  },
  plantInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center'
  },
  plantTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  plantName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: THEME.colors.text
  },
  waterQuickBtn: {
    backgroundColor: THEME.colors.primary,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  waterIconBtn: {
    fontFamily: 'Material Icons',
    fontSize: 16,
    color: '#ffffff'
  },
  plantLocation: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 1
  },
  progressContainer: {
    marginTop: 10
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4
  },
  progressLabel: {
    fontSize: 10,
    color: THEME.colors.textSecondary
  },
  progressPercent: {
    fontSize: 10,
    fontWeight: 'bold',
    color: THEME.colors.primary
  },
  progressBarBg: {
    height: 6,
    borderRadius: 3,
    backgroundColor: THEME.colors.surfaceContainer,
    overflow: 'hidden'
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: THEME.colors.primary,
    borderRadius: 3
  },
  
  // DIAGNOSTIC STYLES
  viewfinder: {
    aspectRatio: 3 / 4,
    borderRadius: 24,
    backgroundColor: '#000000',
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 16,
    elevation: 4
  },
  viewfinderPlaceholder: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover'
  },
  scanLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: THEME.colors.primaryFixed,
    shadowColor: THEME.colors.primaryFixed,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 5
  },
  focusFrame: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 24,
    borderColor: 'rgba(0, 0, 0, 0.25)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  focusCenterDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: THEME.colors.primaryFixed
  },
  liveBadge: {
    position: 'absolute',
    top: 16,
    left: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
    marginRight: 6
  },
  liveText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 1
  },
  cameraToggleBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(0,0,0,0.6)',
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center'
  },
  cameraToggleText: {
    fontSize: 16
  },
  shutterRow: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20
  },
  sideShutterBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  sideShutterText: {
    fontFamily: 'Material Icons',
    fontSize: 18,
    color: '#ffffff'
  },
  mainShutterBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2
  },
  mainShutterInner: {
    width: '100%',
    height: '100%',
    borderRadius: 28,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center'
  },
  mainShutterIcon: {
    fontFamily: 'Material Icons',
    fontSize: 22,
    color: THEME.colors.primary
  },
  scannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99
  },
  scannerOverlayText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 14,
    marginTop: 10
  },
  recentDiagList: {
    flexDirection: 'row',
    marginBottom: 12
  },
  diagItemCard: {
    width: 120,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 8,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#e5e5e5'
  },
  diagItemImg: {
    width: '100%',
    height: 70,
    borderRadius: 10,
    resizeMode: 'cover'
  },
  diagItemBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: THEME.colors.secondaryContainer,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8
  },
  diagItemBadgeText: {
    color: THEME.colors.onSecondaryContainer,
    fontSize: 8,
    fontWeight: 'bold'
  },
  diagItemTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    color: THEME.colors.text,
    marginTop: 6
  },
  
  // PARTAGER STYLES
  shareToggleContainer: {
    height: 44,
    borderRadius: 22,
    backgroundColor: THEME.colors.surfaceContainer,
    padding: 3,
    flexDirection: 'row',
    marginBottom: 16
  },
  shareToggleBtn: {
    flex: 1,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center'
  },
  shareToggleBtnActive: {
    backgroundColor: THEME.colors.primary
  },
  shareToggleText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: THEME.colors.textSecondary
  },
  shareToggleTextActive: {
    color: '#ffffff'
  },
  shareImageCard: {
    height: 120,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: THEME.colors.outlineVariant,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    overflow: 'hidden'
  },
  shareImagePreview: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover'
  },
  shareImagePlaceholder: {
    alignItems: 'center'
  },
  sharePhotoIcon: {
    fontFamily: 'Material Icons',
    fontSize: 28,
    color: THEME.colors.primary
  },
  sharePhotoLabel: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 4
  },
  formContainer: {
    gap: 12
  },
  formLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
    paddingHorizontal: 4
  },
  formLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: THEME.colors.text,
    marginLeft: 4
  },
  aiSuggestBtn: {
    fontSize: 10,
    color: THEME.colors.primary,
    fontWeight: 'bold'
  },
  formInput: {
    height: 48,
    borderRadius: 24,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: THEME.colors.surfaceContainerHigh,
    paddingHorizontal: 16,
    fontSize: 13,
    color: THEME.colors.text
  },
  formRow: {
    flexDirection: 'row'
  },
  formTextarea: {
    height: 80,
    borderRadius: 16,
    textAlignVertical: 'top',
    paddingVertical: 12
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 8,
    marginVertical: 4
  },
  switchLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: THEME.colors.text
  },
  submitBtn: {
    backgroundColor: THEME.colors.primary,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12
  },
  submitBtnText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 14
  },
  aiSuggestionBox: {
    backgroundColor: 'rgba(21, 66, 18, 0.05)',
    borderWidth: 1,
    borderColor: THEME.colors.primaryFixed,
    borderRadius: 16,
    padding: 12,
    marginVertical: 4
  },
  aiSuggestionTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    color: THEME.colors.primary
  },
  aiSuggestionBody: {
    fontSize: 10,
    color: '#222',
    marginTop: 4,
    lineHeight: 14
  },
  aiSuggestionFooter: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10
  },
  applyBtn: {
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12
  },
  applyBtnText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: 'bold'
  },
  ignoreBtn: {
    backgroundColor: THEME.colors.surfaceContainer,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12
  },
  ignoreBtnText: {
    color: THEME.colors.textSecondary,
    fontSize: 9,
    fontWeight: 'bold'
  },
  
  // PROFIL STYLES
  scoreBento: {
    backgroundColor: THEME.colors.primaryContainer,
    borderRadius: 24,
    padding: 20,
    alignItems: 'center',
    textAlign: 'center',
    marginBottom: 16
  },
  profileAvatarLarge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: THEME.colors.primaryFixed,
    borderWidth: 3,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12
  },
  profileAvatarTextLarge: {
    color: THEME.colors.primary,
    fontSize: 32,
    fontWeight: 'bold'
  },
  scoreBentoTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: THEME.colors.primaryFixed,
    textTransform: 'uppercase'
  },
  scoreBentoPoints: {
    fontSize: 28,
    fontWeight: '900',
    color: '#ffffff',
    marginTop: 4
  },
  scoreBentoRank: {
    fontSize: 11,
    color: THEME.colors.primaryFixed,
    marginTop: 8
  },
  streakTreeCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e5e5e5',
    padding: 16,
    marginBottom: 16
  },
  streakTreeTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: THEME.colors.text,
    marginBottom: 10
  },
  streakTreeRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  treeEmoji: {
    fontSize: 36
  },
  treeLabel: {
    fontSize: 13,
    fontWeight: 'bold',
    color: THEME.colors.text
  },
  treeSub: {
    fontSize: 10,
    color: THEME.colors.textSecondary,
    marginTop: 1
  },
  treeProgressBg: {
    height: 5,
    borderRadius: 2.5,
    backgroundColor: THEME.colors.surfaceContainer,
    marginTop: 8,
    overflow: 'hidden'
  },
  treeProgressFill: {
    height: '100%',
    backgroundColor: THEME.colors.primary,
    borderRadius: 2.5
  },
  historyRow: {
    flexDirection: 'row',
    marginBottom: 16,
    paddingLeft: 4
  },
  historyDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: THEME.colors.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12
  },
  historyDotText: {
    fontSize: 14
  },
  historyContent: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#f0f0f0'
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2
  },
  historyTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: THEME.colors.text
  },
  historyDate: {
    fontSize: 9,
    color: THEME.colors.outline
  },
  historyDetails: {
    fontSize: 11,
    color: THEME.colors.textSecondary
  },
  
  // NAV BAR STYLES
  navBar: {
    height: 64,
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingBottom: 4,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0
  },
  navBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  navBtnActive: {
    // optional active styling
  },
  navBtnIcon: {
    fontFamily: 'Material Icons',
    fontSize: 22,
    color: THEME.colors.outline
  },
  navBtnIconActive: {
    color: THEME.colors.primary,
    fontVariationSettings: "'FILL' 1"
  },
  navBtnText: {
    fontSize: 9,
    fontWeight: '600',
    color: THEME.colors.outline,
    marginTop: 2
  },
  navBtnTextActive: {
    color: THEME.colors.primary,
    fontWeight: 'bold'
  },
  
  // MODAL STYLES
  modalCenteredView: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)'
  },
  modalView: {
    backgroundColor: THEME.colors.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 5
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: THEME.colors.text
  },
  modalCloseText: {
    fontSize: 16,
    color: THEME.colors.textSecondary
  }
});
