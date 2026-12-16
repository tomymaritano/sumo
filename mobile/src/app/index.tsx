import {useRef, useState} from 'react';
import {Alert, Linking, Platform, Text, View} from 'react-native';
import {CameraView, useCameraPermissions} from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import {api, decimal, Food, format, Macro, Meal, message, Unit} from '../api';
import {useDiary} from '../state';
import {Button, colors, Field, Heading, Page, Sheet, styles} from '../components/ui';

const macroNames: Record<Macro,string>={calories:'Calorías (kcal)',protein:'Proteína (g)',carbs:'Carbohidratos (g)',fat:'Grasas (g)'};
const macroKeys:Macro[]=['calories','protein','carbs','fat'];
const blank:Food={name:'',amount:1,unit:'porción',source:'manual',calories:null,protein:null,carbs:null,fat:null};
const emptyFields={calories:'',protein:'',carbs:'',fat:''};
type Panel='barcode'|'photo'|'editor';

export default function Today(){
  const {state,refresh}=useDiary();
  const [panel,setPanel]=useState<Panel>();
  const [permission,requestPermission]=useCameraPermissions();
  const [feed,setFeed]=useState(false);
  const [code,setCode]=useState('');
  const [photoKind,setPhotoKind]=useState<'label'|'plate'>('label');
  const [draft,setDraft]=useState<Food>(blank);
  const [name,setName]=useState('');
  const [amount,setAmount]=useState('1');
  const [unit,setUnit]=useState<Unit>('porción');
  const [fields,setFields]=useState(emptyFields);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const lock=useRef(false);
  const meals=state?.meals.filter(m=>m.date===state.date)??[];
  const totals={calories:0,protein:0,carbs:0,fat:0};
  for(const m of meals) for(const k of macroKeys) totals[k]+=m[k]??0;
  const left=Math.max(0,(state?.goal??160)-totals.protein);
  const unknown=meals.filter(m=>m.protein===null).length;

  function open(next:Panel){
    setError('');setFeed(false);setCode('');setPanel(next);
    if(next==='editor') edit(blank);
  }
  function close(){if(!lock.current){setFeed(false);setPanel(undefined);setError('');}}
  function edit(food:Food){
    const values={...emptyFields};
    for(const k of macroKeys){values[k]=food[k]===null?'':String(food[k]);}
    setDraft(food);setName(food.name);setAmount(String(food.amount));setUnit(food.unit);setFields(values);
    setError('');setPanel('editor');
  }
  async function task(fn:()=>Promise<void>){
    if(lock.current)return;
    lock.current=true;setBusy(true);setError('');
    try{await fn();}catch(err){setError(message(err));}
    finally{lock.current=false;setBusy(false);}
  }
  async function lookup(value:string){
    const barcode=value.trim();
    if(lock.current)return;
    if(!/^\d{8,14}$/.test(barcode)){setError('Escribí un código de 8 a 14 dígitos.');return;}
    setFeed(false);setCode(barcode);
    await task(async()=>edit(await api<Food>('/products/'+barcode)));
  }
  async function photo(useCamera:boolean){
    await task(async()=>{
      if(useCamera){
        const p=await ImagePicker.requestCameraPermissionsAsync();
        if(!p.granted)throw new Error('Activá el permiso de cámara o elegí una foto.');
      }
      const opts:ImagePicker.ImagePickerOptions={mediaTypes:['images'],base64:true,quality:.55};
      const asset=useCamera?await ImagePicker.launchCameraAsync(opts):await ImagePicker.launchImageLibraryAsync(opts);
      if(asset.canceled)return;
      const image=asset.assets[0]?.base64;
      if(!image || image.length>8*1024*1024)throw new Error('Elegí una foto JPEG, PNG o WebP de menos de 6 MB.');
      edit(await api<Food>('/scan','POST',{image,kind:photoKind}));
    });
  }
  async function save(){
    await task(async()=>{
      const quantity=decimal(amount);
      if(!name.trim() || !Number.isFinite(quantity) || quantity<=0)throw new Error('Ingresá el nombre y una cantidad mayor que cero.');
      const values={calories:null,protein:null,carbs:null,fat:null} as Record<Macro,number|null>;
      for(const k of macroKeys){
        if(!fields[k].trim())continue;
        const val=decimal(fields[k]);
        if(!Number.isFinite(val))throw new Error('Usá números positivos en la información nutricional.');
        values[k]=Math.round(val*quantity/(draft.source==='manual' && unit!=='porción'?100:draft.amount)*10)/10;
      }
      if(macroKeys.every(k=>values[k]===null))throw new Error('Cargá al menos un valor nutricional.');
      await api<Meal>('/meals','POST',{name:name.trim(),amount:quantity,unit,source:draft.source,barcode:draft.barcode,...values});
      setPanel(undefined);
      await refresh();
    });
  }
  function remove(meal:Meal){
    const doRemove=()=>void task(async()=>{await api('/meals/'+meal.id,'DELETE');await refresh();});
    if(Platform.OS==='web'){if(globalThis.confirm('¿Eliminar '+meal.name+'?'))doRemove();}
    else Alert.alert('Eliminar comida',meal.name,[{text:'Cancelar',style:'cancel'},{text:'Eliminar',style:'destructive',onPress:doRemove}]);
  }

  return <Page>
    <Heading label="SUMO" title="Hoy"><Text style={styles.body}>{state?new Intl.DateTimeFormat('es-AR',{day:'numeric',month:'long',weekday:'long',timeZone:'UTC'}).format(new Date(state.date+'T12:00:00Z')):'Tu diario de comidas y entrenamiento'}</Text></Heading>
    <View style={{backgroundColor:colors.dark,borderRadius:20,padding:20,gap:12}}>
      <Text style={[styles.eyebrow,{color:colors.lime}]}>PROTEÍNA REGISTRADA</Text>
      <Text style={{fontSize:38,fontWeight:'800',color:colors.paper,letterSpacing:-1}}>{state?format(totals.protein)+' g':'—'} <Text style={{fontSize:16,color:'#C6D6CD'}}>/ {state?.goal??160} g</Text></Text>
      <View style={{height:7,backgroundColor:'#405D51',borderRadius:12,overflow:'hidden'}}><View style={{width:`${Math.min(100,totals.protein/(state?.goal??160)*100)}%`,height:'100%',backgroundColor:colors.lime}}/></View>
      <Text style={{color:'#D6E3DA',lineHeight:20}}>{state?(left>0?`Faltan ${format(left)} g según lo anotado.`:'Objetivo diario alcanzado.'):'Conectá el diario para ver tu total.'}{unknown? ` ${unknown} sin dato de proteína.`:''}</Text>
    </View>
    <View style={styles.wrap}>
      <Button label="Escanear código" onPress={()=>open('barcode')} disabled={!state}/>
      <Button label="Analizar foto" onPress={()=>open('photo')} quiet disabled={!state}/>
      <Button label="Cargar a mano" onPress={()=>open('editor')} quiet disabled={!state}/>
    </View>
    <View style={styles.card}>
      <Text style={styles.title}>Comidas de hoy</Text>
      <Text style={styles.body}>Totales anotados · {format(totals.calories)} kcal · {format(totals.carbs)} g carb. · {format(totals.fat)} g grasa</Text>
      {meals.length===0?<Text style={styles.body}>Todavía no registraste comidas.</Text>:null}
      {[...meals].reverse().map(m=><View key={m.id} style={[styles.row,{justifyContent:'space-between',paddingTop:9,borderTopWidth:1,borderTopColor:colors.border}]}>
        <View style={{flex:1,gap:3}}><Text style={styles.label}>{m.name}</Text><Text style={styles.body}>{format(m.amount)} {m.unit==='porción'&&m.amount!==1?'porciones':m.unit} · {m.protein===null?'proteína sin dato':format(m.protein)+' g proteína'}{m.source==='plate'?' · estimado':''}</Text></View>
        <Button quiet label="Eliminar" disabled={busy} onPress={()=>remove(m)}/>
      </View>)}
    </View>
    <Text style={styles.body}>Datos de <Text accessibilityRole="link" onPress={()=>void Linking.openURL('https://world.openfoodfacts.org/')} style={{color:colors.green,textDecorationLine:'underline'}}>Open Food Facts</Text> (ODbL). Revisá la etiqueta antes de guardarlos.</Text>
    {error&&!panel?<Text style={styles.error} accessibilityRole="alert">{error}</Text>:null}
    {panel?<Sheet title={panel==='barcode'?'Escanear código':panel==='photo'?'Analizar comida':'Registrar comida'} onClose={close}>
      {panel==='barcode'?<>
        {feed && permission?.granted?<CameraView style={{height:230,borderRadius:12,overflow:'hidden'}} barcodeScannerSettings={{barcodeTypes:['ean13','ean8','upc_a','upc_e','itf14','code128']}} onBarcodeScanned={({data})=>void lookup(data)}/>:null}
        {!feed?<Button label="Abrir cámara" disabled={busy} quiet onPress={()=>void task(async()=>{const p=permission?.granted?permission:await requestPermission();if(p.granted)setFeed(true);else throw new Error('Activá el permiso de cámara o ingresá el código a mano.');})}/>:null}
        <Field label="Código de barras" placeholder="Ej. 3017620422003" value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={14}/>
        <Button label={busy?'Buscando…':'Buscar producto'} disabled={busy} onPress={()=>void lookup(code)}/>
        <Button label="Cargar los datos a mano" quiet disabled={busy} onPress={()=>edit({...blank,barcode:/^\d{8,14}$/.test(code)?code:undefined})}/>
      </>:null}
      {panel==='photo'?<>
        <Text style={styles.body}>La imagen se envía para leer los datos. Revisá los resultados antes de guardar.</Text>
        {!state?.photoEnabled?<Text style={styles.body}>Disponible al configurar la clave de OpenAI en el servidor. Podés usar código de barras o cargar los datos a mano.</Text>:<>
          <View style={styles.wrap}><Button label="Etiqueta nutricional" quiet={photoKind!=='label'} disabled={busy} onPress={()=>setPhotoKind('label')}/><Button label="Plato preparado" quiet={photoKind!=='plate'} disabled={busy} onPress={()=>setPhotoKind('plate')}/></View>
          {Platform.OS!=='web'?<Button label="Sacar foto" disabled={busy} onPress={()=>void photo(true)}/>:null}
          <Button label={busy?'Analizando…':'Elegir foto'} disabled={busy} onPress={()=>void photo(false)} quiet/>
        </>}
      </>:null}
      {panel==='editor'?<>
        <Field label="Nombre de la comida" value={name} onChangeText={setName} maxLength={120}/>
        <Field label="Cuánto comiste" value={amount} onChangeText={setAmount} keyboardType="decimal-pad"/>
        {draft.source==='manual'?<View style={styles.wrap}>{(['porción','g','ml'] as const).map(u=><Button key={u} label={u} quiet={unit!==u} onPress={()=>setUnit(u)}/>)}</View>:<Text style={styles.body}>Unidad: {draft.unit}</Text>}
        <Text style={styles.body}>{draft.source==='manual'?(unit==='porción'?'Ingresá los valores por una porción.':`Ingresá valores por 100 ${unit}, como en la etiqueta.`):`Valores de referencia por ${draft.amount} ${draft.unit}. ${draft.note??''}`}</Text>
        {macroKeys.map(k=><Field key={k} label={macroNames[k]} keyboardType="decimal-pad" value={fields[k]} onChangeText={value=>setFields(prev=>({...prev,[k]:value}))}/>)}
        <Button label={busy?'Guardando…':'Guardar comida'} disabled={busy} onPress={()=>void save()}/>
      </>:null}
      {error?<Text style={styles.error} accessibilityRole="alert">{error}</Text>:null}
    </Sheet>:null}
  </Page>;
}
