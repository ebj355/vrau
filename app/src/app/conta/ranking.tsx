import { useRouter } from 'expo-router'
import { Image } from 'expo-image'
import { Pressable, View } from 'react-native'
import { Cartao, Grupo } from '@/componentes/Base'
import { LogoEmpresa, Nota } from '@/componentes/Empresa'
import { Carrega } from '@/componentes/Estados'
import { Tela } from '@/componentes/Tela'
import { Apoio, Secao, T } from '@/componentes/Texto'
import { ilustracao } from '@/imagens'
import { useRanking } from '@/lib/consultas'
import { cor } from '@/tema'

export default function Ranking() {
  const router = useRouter(), q = useRanking()
  return (
    <Tela titulo="Nível e ranking" atualizar={q.refetch}>
      <Carrega q={q}>{(r) => { const falta = r.meta - r.turnos; return (
        <View style={{ gap: 14 }}>
          <Cartao style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><Image source={ilustracao('trofeu')} style={{ width: 64, height: 64 }} contentFit="contain" /><View style={{ flex: 1 }}><T tam={22} peso={800}>Nível {r.nivel}</T><Apoio tam={14}>{r.turnos === 1 ? '1 turno concluído' : `${r.turnos} turnos concluídos`}</Apoio></View></View>
            {r.proximo && <><View style={{ height: 10, borderRadius: 5, backgroundColor: cor.linha, overflow: 'hidden' }} accessible accessibilityLabel={`${r.turnos} de ${r.meta} turnos`}><View style={{ height: 10, borderRadius: 5, width: `${Math.min(100, (r.turnos / r.meta) * 100)}%`, backgroundColor: cor.mata }} /></View><T peso={600}>{falta === 1 ? 'Falta 1 turno' : `Faltam ${falta} turnos`} para o nível {r.proximo}</T></>}
            <Apoio>O nível mostra sua experiência no app. Recusar vaga não tira pontos e o nível não muda a ordem das vagas.</Apoio>
          </Cartao>
          <Secao>Empresas mais bem avaliadas</Secao>
          {r.empresas.length ? <Grupo>{r.empresas.map((x, i) => <Pressable key={x.id} onPress={() => router.push(`/empresa/${x.id}`)} accessibilityRole="button" accessibilityLabel={`${i + 1}º ${x.nome}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13 }}><T peso={800} cor={cor.texto2} style={{ width: 26 }}>{i + 1}º</T><LogoEmpresa path={x.logo_path} nome={x.nome} tam={44} /><View style={{ flex: 1 }}><T peso={600}>{x.nome}</T><Apoio>{x.segmento}</Apoio></View><Nota n={x.nota} qtd={x.avaliacoes} /></Pressable>)}</Grupo> : <Apoio>Ainda não há avaliações suficientes.</Apoio>}
        </View>) }}</Carrega>
    </Tela>
  )
}
