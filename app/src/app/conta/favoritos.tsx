import { useRouter } from 'expo-router'
import { View } from 'react-native'
import { Cartao } from '@/componentes/Base'
import { LogoEmpresa, Nota } from '@/componentes/Empresa'
import { Carrega, Vazio } from '@/componentes/Estados'
import { Icone } from '@/componentes/Icone'
import { Tela } from '@/componentes/Tela'
import { Apoio, Secao, T } from '@/componentes/Texto'
import { VagaLinha } from '@/componentes/VagaLinha'
import { useFavoritos } from '@/lib/consultas'
import { cor } from '@/tema'

export default function Favoritos() {
  const router = useRouter(), q = useFavoritos()
  return (
    <Tela titulo="Favoritos" atualizar={q.refetch}>
      <Carrega q={q}>{(f) => !f.vagas.length && !f.empresas.length ? <Vazio titulo="Nada salvo ainda" texto="Toque no coração de uma vaga ou empresa para achar rápido depois." imagem="sacolas" /> : (
        <View style={{ gap: 12 }}>
          <Secao>Empresas</Secao>
          {f.empresas.map((x) => <Cartao key={x.id} onPress={() => router.push(`/empresa/${x.id}`)} rotulo={x.nome} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><LogoEmpresa path={x.logo_path} nome={x.nome} tam={48} /><View style={{ flex: 1 }}><T peso={700}>{x.nome}</T><Apoio>{x.segmento}</Apoio></View><Nota n={x.nota} /><Icone nome="seta" tam={18} cor={cor.texto2} /></Cartao>)}
          {!f.empresas.length && <Apoio>Nenhuma empresa favorita.</Apoio>}
          <Secao style={{ marginTop: 6 }}>Vagas</Secao>
          {f.vagas.map((v) => <VagaLinha key={v.id} v={v} />)}{!f.vagas.length && <Apoio>Nenhuma vaga salva aberta agora.</Apoio>}
        </View>)}</Carrega>
    </Tela>
  )
}
