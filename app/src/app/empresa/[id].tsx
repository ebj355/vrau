import { useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import { dia } from '@/contrato'
import { Cartao, Etiqueta, Pilula } from '@/componentes/Base'
import { Estrelas, LogoEmpresa, Nota } from '@/componentes/Empresa'
import { Carrega, EsqueletoLista, Vazio } from '@/componentes/Estados'
import { Icone } from '@/componentes/Icone'
import { Tela } from '@/componentes/Tela'
import { Apoio, Secao, T } from '@/componentes/Texto'
import { VagaLinha } from '@/componentes/VagaLinha'
import { avisar, avisarErro } from '@/lib/aviso'
import { consultas, favoritar, useEmpresa, useVagas } from '@/lib/consultas'
import { cor, margem } from '@/tema'

export default function Empresa() {
  const { id } = useLocalSearchParams<{ id: string }>(), q = useEmpresa(id), v = useVagas({ empresa_id: id, raio_km: 50 })
  return (
    <Tela titulo="Empresa" atualizar={() => Promise.all([q.refetch(), consultas.invalidateQueries({ queryKey: ['vagas'] })])}>
      <Carrega q={q}>{(x) => (
        <View style={{ gap: 16 }}>
          <View style={{ height: 84, marginHorizontal: -margem, marginTop: -6, backgroundColor: cor.mata }} />
          <View style={{ alignItems: 'center', gap: 5, marginTop: -62 }}>
            <LogoEmpresa path={x.logo_path} nome={x.nome} tam={84} />
            <T tam={23} peso={800} titulo centro>{x.nome}</T>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Nota n={x.nota} qtd={x.avaliacoes} tam={14} /><Apoio>{x.segmento}</Apoio><Etiqueta texto="Verificada" tom="verde" /></View>
            {!!x.apresentacao && <T centro cor={cor.texto2} style={{ marginTop: 4 }}>{x.apresentacao}</T>}
            <View style={{ marginTop: 6 }}><Pilula icone="coracao" texto={x.favorita ? 'Empresa favorita' : 'Favoritar empresa'} ligada={x.favorita} onPress={() => { favoritar('empresa', id, !x.favorita).then(() => avisar(x.favorita ? 'Tirada dos favoritos' : 'Avisamos quando ela publicar vaga')).catch(avisarErro) }} /></View>
          </View>
          <Secao>Vagas abertas</Secao>
          <Carrega q={v} esqueleto={<EsqueletoLista n={2} />}>{(l) => l.length ? <View style={{ gap: 12 }}>{l.map((y) => <VagaLinha key={y.id} v={y} />)}</View> : <Vazio titulo="Nenhuma vaga aberta agora" texto="Favorite a empresa para saber da próxima." />}</Carrega>
          {!!x.lojas?.length && <><Secao>Endereços</Secao><Cartao style={{ gap: 14 }}>{x.lojas.map((l) => <View key={l.id} style={{ flexDirection: 'row', gap: 11 }}><Icone nome="local" cor={cor.mata} /><View style={{ flex: 1 }}><T peso={600}>{l.nome}</T><Apoio>{l.endereco}, {l.bairro}, {l.cidade}</Apoio></View></View>)}</Cartao></>}
          <Secao>O que dizem os profissionais</Secao>
          {x.comentarios.length ? x.comentarios.map((c, i) => (
            <Cartao key={i}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T peso={700}>{c.autor}</T><Apoio>{dia(c.criado_em)}</Apoio></View>
              <Estrelas valor={c.estrelas} tam={16} /><T>{c.comentario}</T>
              {!!c.resposta && <View style={{ backgroundColor: cor.nevoa, borderRadius: 12, padding: 12 }}><T tam={13} peso={700}>Resposta da empresa</T><Apoio>{c.resposta}</Apoio></View>}
            </Cartao>)) : <Apoio>Ainda não há comentários.</Apoio>}
        </View>)}</Carrega>
    </Tela>
  )
}
