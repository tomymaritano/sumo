import {ReactNode} from 'react';
import {ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useDiary} from '../state';

export const colors={bg:'#F3F4EF',paper:'#FFFFFF',ink:'#122520',dim:'#54635C',green:'#124A36',dark:'#132E25',lime:'#DBF58D',border:'#DCE3DB',warning:'#8B3528'};
export const styles=StyleSheet.create({
  screen:{flex:1,backgroundColor:colors.bg},
  content:{width:'100%',maxWidth:760,alignSelf:'center',paddingHorizontal:20,paddingTop:22,paddingBottom:34,gap:16},
  heading:{fontSize:35,fontWeight:'800',letterSpacing:-1.2,color:colors.ink},
  eyebrow:{color:colors.green,fontSize:12,fontWeight:'800',letterSpacing:1.5},
  body:{color:colors.dim,fontSize:15,lineHeight:22},
  title:{fontSize:21,fontWeight:'800',letterSpacing:-.35,color:colors.ink},
  card:{backgroundColor:colors.paper,borderWidth:1,borderColor:colors.border,borderRadius:18,padding:16,gap:9},
  row:{flexDirection:'row',alignItems:'center',gap:10},
  wrap:{flexDirection:'row',flexWrap:'wrap',gap:8,alignItems:'center'},
  label:{fontSize:14,fontWeight:'700',color:colors.ink},
  input:{borderWidth:1,borderColor:colors.border,borderRadius:10,backgroundColor:colors.paper,padding:12,color:colors.ink,fontSize:16,minHeight:47},
  error:{color:colors.warning,fontSize:14,lineHeight:20},
  overlay:{flex:1,backgroundColor:'#11241DD9',justifyContent:'center',padding:14},
  sheet:{alignSelf:'center',width:'100%',maxWidth:570,maxHeight:'93%',borderRadius:20,backgroundColor:colors.bg,overflow:'hidden'},
});

export function Page({children}:{children:ReactNode}){
  const {busy,state,problem,refresh}=useDiary();
  return <SafeAreaView edges={['top','left','right']} style={styles.screen}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      {problem ? <View style={styles.card}><Text accessibilityRole="alert" style={styles.error}>{problem}</Text><Button label="Reintentar conexión" onPress={()=>void refresh()} quiet /></View> : null}
      {busy&&!state?<ActivityIndicator color={colors.green} accessibilityLabel="Cargando diario"/>:null}
      {children}
    </ScrollView>
  </SafeAreaView>;
}
export function Heading({label,title,children}:{label:string;title:string;children?:ReactNode}){
  return <View style={{gap:4}}><Text style={styles.eyebrow}>{label}</Text><Text accessibilityRole="header" style={styles.heading}>{title}</Text>{children}</View>;
}
export function Button({label,onPress,quiet=false,disabled=false}:{label:string;onPress:()=>void;quiet?:boolean;disabled?:boolean}){
  return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={({pressed})=>({backgroundColor:quiet?colors.bg:colors.green,borderWidth:1,borderColor:quiet?colors.border:colors.green,paddingVertical:11,paddingHorizontal:14,minHeight:44,borderRadius:10,alignItems:'center',justifyContent:'center',opacity:disabled?.5:pressed?.75:1})}>
    <Text style={{color:quiet?colors.ink:colors.paper,fontWeight:'700',fontSize:14,textAlign:'center'}}>{label}</Text>
  </Pressable>;
}
export function Field({label,...props}:TextInputProps&{label:string}){
  return <View style={{gap:5,flexShrink:1}}><Text style={styles.label}>{label}</Text><TextInput accessibilityLabel={label} placeholderTextColor={colors.dim} {...props} style={[styles.input,props.style]}/></View>;
}
export function Sheet({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}){
  return <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={styles.overlay}>
      <View style={styles.sheet} accessibilityViewIsModal>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:18,gap:14}}>
          <View style={[styles.row,{justifyContent:'space-between'}]}><Text accessibilityRole="header" style={styles.title}>{title}</Text><Button label="Cerrar" onPress={onClose} quiet/></View>
          {children}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}
