import 'react-native-url-polyfill/auto';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, ActivityIndicator, FlatList, Image, KeyboardAvoidingView, Linking, Platform, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://mkwdkfsblgjtzcvyjaaq.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Vvuh1p10JsNw0sY5qLLvMw_mUBUrHGj';
const ADMIN_ID = 'dfb5b368-3439-414d-bfb3-79310edb6064';
const WHATSAPP = '972569491486';
const db = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false }
});
const GOLD = '#D6AD55';
const CATS = ['الكل', 'أراضٍ', 'بيوت', 'شقق', 'محلات ومخازن', 'إيجار'];
const clean = v => String(v ?? '').trim();
const titleOf = p => p.title || p.property_title || p.name || 'عقار بدون عنوان';
const typeOf = p => p.category || p.property_type || p.type || 'عقار';
const locationOf = p => p.location || p.area_name || p.address || 'يطا';
const priceOf = p => p.price ? String(p.price) : 'السعر عند التواصل';
const imageOf = p => p.image_url || p.image || p.photo || p.cover_image || '';

function Field({ label, value, onChangeText, placeholder, multiline=false, keyboardType='default', secureTextEntry=false }) {
  return <View style={{marginBottom:12}}>
    <Text style={s.label}>{label}</Text>
    <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder || label} placeholderTextColor="#888" multiline={multiline} keyboardType={keyboardType} secureTextEntry={secureTextEntry} style={[s.input, multiline && {height:94,textAlignVertical:'top'}]} />
  </View>;
}
function Btn({children,onPress,light=false,small=false}) {
  return <TouchableOpacity onPress={onPress} style={[s.btn, light && s.btnLight, small && {paddingVertical:8,paddingHorizontal:12}]}><Text style={[s.btnText,light && {color:GOLD}]}>{children}</Text></TouchableOpacity>;
}
function PropertyCard({item,onAppointment}) {
  return <View style={s.card}>
    {imageOf(item) ? <Image source={{uri:imageOf(item)}} style={s.photo} resizeMode="cover"/> : <View style={[s.photo,s.placeholder]}><Text style={{color:GOLD,fontSize:19,fontWeight:'bold'}}>المكتب الذهبي</Text></View>}
    <Text style={s.cardTitle}>{titleOf(item)}</Text>
    <Text style={s.muted}>{typeOf(item)} · {locationOf(item)}</Text>
    <Text style={s.price}>{priceOf(item)} {item.price ? 'د.أ' : ''}</Text>
    {!!item.description && <Text style={s.body}>{item.description}</Text>}
    <View style={s.actions}><Btn onPress={onAppointment}>طلب معاينة</Btn><Btn light onPress={()=>Linking.openURL('https://wa.me/'+WHATSAPP)}>واتساب</Btn></View>
  </View>;
}
export default function App() {
  const [tab,setTab] = useState('properties');
  const [properties,setProperties] = useState([]);
  const [loading,setLoading] = useState(true);
  const [search,setSearch] = useState('');
  const [category,setCategory] = useState('الكل');
  const [user,setUser] = useState(null);
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [adminReady,setAdminReady] = useState(false);
  const [editId,setEditId] = useState('');
  const [pTitle,setPTitle] = useState('');
  const [pType,setPType] = useState('أراضٍ');
  const [pPrice,setPPrice] = useState('');
  const [pLocation,setPLocation] = useState('يطا');
  const [pArea,setPArea] = useState('');
  const [pDescription,setPDescription] = useState('');
  const [pStatus,setPStatus] = useState('published');
  const [requestType,setRequestType] = useState('طلب شراء');
  const [customerName,setCustomerName] = useState('');
  const [phone,setPhone] = useState('');
  const [requestLocation,setRequestLocation] = useState('');
  const [budget,setBudget] = useState('');
  const [details,setDetails] = useState('');
  const [appointmentId,setAppointmentId] = useState('');
  const [appointmentDate,setAppointmentDate] = useState('');
  const [appointmentTime,setAppointmentTime] = useState('');
  const [notes,setNotes] = useState('');

  async function loadProperties() {
    setLoading(true);
    const {data,error} = await db.from('properties').select('*').eq('status','published').order('created_at',{ascending:false});
    if(error) Alert.alert('تعذر تحميل العقارات',error.message);
    setProperties(data || []);
    setLoading(false);
  }
  useEffect(()=>{ loadProperties(); db.auth.getSession().then(({data})=>{ if(data.session?.user) {setUser(data.session.user);setAdminReady(data.session.user.id===ADMIN_ID);} }); },[]);
  const filtered = useMemo(()=>properties.filter(p=>(category==='الكل'||typeOf(p)===category) && (!search || [titleOf(p),typeOf(p),locationOf(p),p.description].join(' ').toLowerCase().includes(search.toLowerCase()))),[properties,category,search]);

  async function sendService() {
    if(!customerName.trim()||!phone.trim()) return Alert.alert('معلومات ناقصة','أدخل الاسم ورقم الهاتف.');
    const {error}=await db.from('service_requests').insert({request_type:requestType,customer_name:customerName,phone,location:requestLocation,budget,details});
    if(error) return Alert.alert('تعذر الإرسال',error.message);
    Alert.alert('تم','وصل طلبك إلى المكتب، شكراً لك.');
    setCustomerName('');setPhone('');setRequestLocation('');setBudget('');setDetails('');
  }
  async function sendAppointment() {
    if(!appointmentId||!customerName.trim()||!phone.trim()||!appointmentDate.trim()||!appointmentTime.trim()) return Alert.alert('معلومات ناقصة','أكمل العقار والاسم والهاتف والتاريخ والوقت.');
    const p=properties.find(x=>String(x.id)===String(appointmentId));
    const {error}=await db.from('appointments').insert({property_id:appointmentId,property_title:titleOf(p),customer_name:customerName,phone,appointment_date:appointmentDate,appointment_time:appointmentTime,notes,status:'جديد'});
    if(error) return Alert.alert('تعذر الإرسال',error.message);
    Alert.alert('تم','وصل طلب المعاينة إلى المكتب.');
    setAppointmentId('');setAppointmentDate('');setAppointmentTime('');setNotes('');
  }
  async function login() {
    const {data,error}=await db.auth.signInWithPassword({email,password});
    if(error) return Alert.alert('تعذر تسجيل الدخول',error.message);
    if(data.user.id!==ADMIN_ID) { await db.auth.signOut(); return Alert.alert('رفض الدخول','هذا الحساب غير مخوّل للإدارة.'); }
    setUser(data.user);setAdminReady(true);Alert.alert('مرحباً','تم تسجيل دخول المدير.');
  }
  async function logout(){await db.auth.signOut();setUser(null);setAdminReady(false);}
  function resetProperty(){setEditId('');setPTitle('');setPType('أراضٍ');setPPrice('');setPLocation('يطا');setPArea('');setPDescription('');setPStatus('published');}
  function editProperty(p){setEditId(String(p.id));setPTitle(titleOf(p));setPType(typeOf(p));setPPrice(String(p.price??''));setPLocation(locationOf(p));setPArea(String(p.area??''));setPDescription(p.description??'');setPStatus(p.status??'published');}
  async function saveProperty(){
    if(!pTitle.trim()) return Alert.alert('تنبيه','اكتب عنوان العقار.');
    const payload={title:pTitle.trim(),category:pType,location:pLocation.trim(),description:pDescription,status:pStatus};
    if(pPrice.trim() && !Number.isNaN(Number(pPrice))) payload.price=Number(pPrice);
    if(pArea.trim() && !Number.isNaN(Number(pArea))) payload.area=Number(pArea);
    const result=editId ? await db.from('properties').update(payload).eq('id',editId) : await db.from('properties').insert(payload);
    if(result.error) return Alert.alert('تعذر الحفظ',result.error.message);
    Alert.alert('تم','تم حفظ العقار.');resetProperty();await loadProperties();
  }
  async function removeProperty(id){
    Alert.alert('تأكيد الحذف','هل تريد حذف هذا العقار؟',[{text:'إلغاء',style:'cancel'},{text:'حذف',style:'destructive',onPress:async()=>{const {error}=await db.from('properties').delete().eq('id',id);if(error)Alert.alert('خطأ',error.message);else loadProperties();}}]);
  }

  const Header=()=> <View style={s.header}><Text style={s.brand}>المكتب الذهبي للعقارات</Text><Text style={s.subtitle}>يطا · بيع · شراء · تخمين · تأجير</Text></View>;
  const Tabs=()=> <View style={s.tabs}>{[['properties','العقارات'],['services','طلب خدمة'],['appointment','معاينة'],['admin','الإدارة']].map(([key,label])=><TouchableOpacity key={key} onPress={()=>setTab(key)} style={[s.tab,tab===key&&s.tabActive]}><Text style={[s.tabText,tab===key&&{color:'#17130b'}]}>{label}</Text></TouchableOpacity>)}</View>;

  return <SafeAreaView style={s.safe}><StatusBar barStyle="light-content" backgroundColor="#101010"/><Header/><Tabs/>
    <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
    <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      {tab==='properties' && <>
        <Text style={s.heading}>العقارات المتاحة</Text>
        <Field label="ابحث بالعنوان أو المنطقة" value={search} onChangeText={setSearch}/>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8,marginBottom:14}}>{CATS.map(c=><TouchableOpacity key={c} onPress={()=>setCategory(c)} style={[s.filter,category===c&&s.filterOn]}><Text style={{color:category===c?'#17130b':'#e5d8b8'}}>{c}</Text></TouchableOpacity>)}</ScrollView>
        {loading?<ActivityIndicator color={GOLD} size="large"/>:filtered.length?<FlatList data={filtered} scrollEnabled={false} keyExtractor={x=>String(x.id)} renderItem={({item})=><PropertyCard item={item} onAppointment={()=>{setAppointmentId(String(item.id));setTab('appointment');}}/>}/>:<Text style={s.empty}>لا توجد عقارات منشورة حالياً.</Text>}
      </>}
      {tab==='services' && <><Text style={s.heading}>اطلب خدمة عقارية</Text>
        <Text style={s.label}>نوع الطلب</Text><View style={s.choiceRow}>{['طلب شراء','طلب استئجار','طلب بيع عقار','طلب تخمين','أخرى'].map(x=><TouchableOpacity key={x} onPress={()=>setRequestType(x)} style={[s.filter,requestType===x&&s.filterOn]}><Text style={{color:requestType===x?'#17130b':'#eee'}}>{x}</Text></TouchableOpacity>)}</View>
        <Field label="الاسم" value={customerName} onChangeText={setCustomerName}/><Field label="رقم الهاتف" value={phone} onChangeText={setPhone} keyboardType="phone-pad"/><Field label="المنطقة" value={requestLocation} onChangeText={setRequestLocation}/><Field label="الميزانية" value={budget} onChangeText={setBudget}/><Field label="التفاصيل" value={details} onChangeText={setDetails} multiline/><Btn onPress={sendService}>إرسال الطلب</Btn>
      </>}
      {tab==='appointment' && <><Text style={s.heading}>طلب معاينة عقار</Text>
        <Text style={s.label}>اختر العقار</Text>{properties.map(p=><TouchableOpacity key={String(p.id)} onPress={()=>setAppointmentId(String(p.id))} style={[s.option,appointmentId===String(p.id)&&s.optionOn]}><Text style={{color:'#fff'}}>{titleOf(p)} · {locationOf(p)}</Text></TouchableOpacity>)}
        <Field label="اسمك" value={customerName} onChangeText={setCustomerName}/><Field label="رقم الهاتف" value={phone} onChangeText={setPhone} keyboardType="phone-pad"/><Field label="التاريخ (مثال 2026-12-30)" value={appointmentDate} onChangeText={setAppointmentDate}/><Field label="الوقت (مثال 10:30)" value={appointmentTime} onChangeText={setAppointmentTime}/><Field label="ملاحظات" value={notes} onChangeText={setNotes} multiline/><Btn onPress={sendAppointment}>إرسال طلب المعاينة</Btn>
      </>}
      {tab==='admin' && <><Text style={s.heading}>إدارة المكتب</Text>
        {!adminReady ? <><Text style={s.muted}>تسجيل دخول المدير فقط</Text><Field label="البريد الإلكتروني" value={email} onChangeText={setEmail} keyboardType="email-address"/><Field label="كلمة المرور" value={password} onChangeText={setPassword} secureTextEntry/><Btn onPress={login}>دخول</Btn></> :
        <><View style={s.actions}><Text style={s.success}>تم تسجيل دخول المدير</Text><Btn light small onPress={logout}>خروج</Btn></View>
          <Text style={s.cardTitle}>{editId?'تعديل عقار':'إضافة عقار'}</Text>
          <Field label="عنوان العقار" value={pTitle} onChangeText={setPTitle}/>
          <Text style={s.label}>النوع</Text><View style={s.choiceRow}>{CATS.filter(x=>x!=='الكل').map(x=><TouchableOpacity key={x} onPress={()=>setPType(x)} style={[s.filter,pType===x&&s.filterOn]}><Text style={{color:pType===x?'#17130b':'#eee'}}>{x}</Text></TouchableOpacity>)}</View>
          <Field label="السعر (رقم بالدينار)" value={pPrice} onChangeText={setPPrice} keyboardType="decimal-pad"/><Field label="المنطقة" value={pLocation} onChangeText={setPLocation}/><Field label="المساحة (رقم)" value={pArea} onChangeText={setPArea} keyboardType="decimal-pad"/><Field label="الوصف" value={pDescription} onChangeText={setPDescription} multiline/>
          <Text style={s.label}>حالة العقار</Text><View style={s.choiceRow}>{[['published','منشور'],['draft','مسودة']].map(([v,l])=><TouchableOpacity key={v} onPress={()=>setPStatus(v)} style={[s.filter,pStatus===v&&s.filterOn]}><Text style={{color:pStatus===v?'#17130b':'#eee'}}>{l}</Text></TouchableOpacity>)}</View>
          <View style={s.actions}><Btn onPress={saveProperty}>حفظ العقار</Btn><Btn light onPress={resetProperty}>تفريغ</Btn></View>
          <Text style={s.cardTitle}>العقارات المنشورة</Text>{properties.map(p=><View key={String(p.id)} style={s.adminRow}><View style={{flex:1}}><Text style={s.body}>{titleOf(p)}</Text><Text style={s.muted}>{typeOf(p)} · {locationOf(p)}</Text></View><Btn small light onPress={()=>editProperty(p)}>تعديل</Btn><Btn small onPress={()=>removeProperty(p.id)}>حذف</Btn></View>)}
        </>}
      </>}
      <View style={s.footer}><Text style={s.muted}>المكتب الذهبي للعقارات — يطا</Text><Btn light onPress={()=>Linking.openURL('https://wa.me/'+WHATSAPP)}>تواصل عبر واتساب</Btn><Text style={s.muted}>+972569491486</Text></View>
    </ScrollView></KeyboardAvoidingView>
  </SafeAreaView>;
}
const s=StyleSheet.create({
 safe:{flex:1,backgroundColor:'#101010'},header:{backgroundColor:'#080808',padding:18,borderBottomWidth:1,borderColor:GOLD},brand:{color:GOLD,fontSize:23,fontWeight:'bold',textAlign:'center'},subtitle:{color:'#ccc',textAlign:'center',marginTop:4},tabs:{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:7,padding:10,backgroundColor:'#171717'},tab:{borderWidth:1,borderColor:'#80672f',paddingVertical:9,paddingHorizontal:12,borderRadius:9},tabActive:{backgroundColor:GOLD},tabText:{color:GOLD,fontWeight:'bold',fontSize:13},content:{padding:15,paddingBottom:40},heading:{fontSize:22,color:GOLD,fontWeight:'bold',marginBottom:16},label:{color:'#ddd',fontSize:14,marginBottom:5,textAlign:'right'},input:{backgroundColor:'#1b1b1b',borderWidth:1,borderColor:'#444',borderRadius:9,color:'#fff',padding:12,textAlign:'right',fontSize:15},card:{backgroundColor:'#1b1b1b',borderWidth:1,borderColor:'#393939',borderRadius:13,padding:13,marginBottom:14},photo:{height:185,width:'100%',borderRadius:9,marginBottom:10},placeholder:{backgroundColor:'#29251b',alignItems:'center',justifyContent:'center'},cardTitle:{color:GOLD,fontSize:18,fontWeight:'bold',textAlign:'right',marginBottom:6},muted:{color:'#aaa',textAlign:'right',marginBottom:6},body:{color:'#eee',textAlign:'right',lineHeight:22,marginTop:8},price:{color:GOLD,fontWeight:'bold',fontSize:18,textAlign:'right',marginTop:8},actions:{flexDirection:'row',flexWrap:'wrap',gap:8,alignItems:'center',marginTop:10,marginBottom:8},btn:{backgroundColor:GOLD,paddingVertical:11,paddingHorizontal:16,borderRadius:9,alignItems:'center',justifyContent:'center'},btnLight:{backgroundColor:'transparent',borderWidth:1,borderColor:GOLD},btnText:{color:'#17130b',fontWeight:'bold'},filter:{borderWidth:1,borderColor:'#69552b',borderRadius:20,paddingVertical:8,paddingHorizontal:12,margin:3},filterOn:{backgroundColor:GOLD},empty:{color:'#aaa',textAlign:'center',padding:24},choiceRow:{flexDirection:'row',flexWrap:'wrap',marginBottom:10},option:{padding:12,backgroundColor:'#202020',borderRadius:8,borderWidth:1,borderColor:'#444',marginBottom:7},optionOn:{borderColor:GOLD,backgroundColor:'#302817'},success:{color:'#a8e6ad',fontWeight:'bold'},adminRow:{flexDirection:'row',alignItems:'center',gap:6,backgroundColor:'#202020',padding:9,borderRadius:8,marginBottom:8},footer:{alignItems:'center',borderTopWidth:1,borderColor:'#333',paddingTop:20,marginTop:25,gap:8}
});
