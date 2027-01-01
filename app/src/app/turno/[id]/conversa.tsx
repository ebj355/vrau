import { useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { FlatList, View } from 'react-native'
import { dia, hora } from '@/contrato'
import { Aviso } from '@/componentes/Base'
import { Botao } from '@/componentes/Botao'
import { Campo } from '@/componentes/Campo'
import { Bolha } from '@/componentes/Conversa'
import { Carrega, Vazio } from '@/componentes/Estados'
import { Tela } from '@/componentes/Tela'
import { Apoio } from '@/componentes/Texto'
import { rpc } from '@/lib/api'
import { consultas, useConversa, useTurno } from '@/lib/consultas'
import { margem } from '@/tema'

export default function Conversa() {
  const { id } = useLocalSearchParams<{ id: string }>(), q = useConversa(id), t = useTurno(id).data, [texto, setTexto] = useState(''), n = q.data?.mensagens.length ?? 0
  useEffect(() => { void consultas.invalidateQueries({ queryKey: ['turnos'] }) }, [n]) // abrir a conversa zera as não lidas
  const enviar = async () => { await rpc('mensagem_enviar', { p_turno: id, p_lado: 'T', p_texto: texto }); setTexto(''); await q.refetch() }
  return (
    <Tela titulo={t?.empresa ?? 'Conversa'} rola={false} rodape={q.data?.aberta ? (
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}><View style={{ flex: 1 }}><Campo rotulo="Mensagem" semRotulo valor={texto} onMuda={setTexto} linhas={1} maxLength={1000} placeholder="Escreva uma mensagem" style={{ minHeight: 54, maxHeight: 120 }} /></View><Botao titulo="Enviar" desligado={!texto.trim()} onPress={enviar} /></View>
    ) : q.data && <Apoio centro>Esta conversa está encerrada.</Apoio>}>
      <Carrega q={q}>{(c) => (
        <FlatList data={[...c.mensagens].reverse()} inverted={c.mensagens.length > 0} keyExtractor={(m) => String(m.id)} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: margem, gap: 10 }}
          renderItem={({ item: m }) => <Bolha minha={m.minha} texto={m.texto} pe={`${dia(m.criado_em)}, ${hora(m.criado_em)}${m.minha && m.lida ? ' · lida' : ''}`} />}
          ListFooterComponent={<Aviso tipo="info" texto="Não envie seu código nem combine pagamento por fora. Assim você continua protegido." />} ListEmptyComponent={<Vazio titulo="Nenhuma mensagem ainda" texto="Tire dúvidas sobre o turno com a empresa." imagem="sino" />} />)}</Carrega>
    </Tela>
  )
}
