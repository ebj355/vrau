import { Tabs } from 'expo-router/js-tabs'
import { BarraAbas } from '@/componentes/BarraAbas'
import { cor } from '@/tema'

export default function Abas() {
  return (
    <Tabs tabBar={(p) => <BarraAbas {...p} />} backBehavior="firstRoute" screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: cor.nevoa } }}>
      {['inicio', 'mapa', 'turnos', 'ganhos', 'perfil'].map((n) => <Tabs.Screen key={n} name={n} />)}
    </Tabs>
  )
}
