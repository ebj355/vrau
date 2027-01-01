import { useRouter } from 'expo-router'
import { View } from 'react-native'
import { DocumentoItem } from '@/componentes/DocumentoItem'
import { Grupo, Item } from '@/componentes/Base'
import { Carrega } from '@/componentes/Estados'
import { Tela } from '@/componentes/Tela'
import { Apoio, Secao } from '@/componentes/Texto'
import { useSessao } from '@/lib/consultas'

export default function Documentos() {
  const router = useRouter(), q = useSessao()
  return (
    <Tela titulo="Documentos" atualizar={q.refetch}>
      <Carrega q={q}>{(s) => { const doc = (x: string) => s.trabalhador?.documentos.find((d) => d.tipo === x), ok = s.trabalhador?.situacao === 'aprovado'; return (
        <View style={{ gap: 12 }}>
          <Grupo><Item icone="escudo" titulo="Situação do cadastro" texto={ok ? 'Aprovado' : 'Acompanhe a análise'} onPress={() => router.push('/cadastro/status')} /></Grupo>
          <Secao>Identidade</Secao>
          <DocumentoItem tipo="identidade" doc={doc('identidade')} dica="Usado só para conferir quem você é." fixo={ok && doc('identidade')?.situacao !== 'recusado'} />
          <DocumentoItem tipo="selfie" doc={doc('selfie')} dica="Comparamos com a foto do documento." fixo={ok && doc('selfie')?.situacao !== 'recusado'} />
          <Secao style={{ marginTop: 6 }}>Para trabalhar de motoboy</Secao>
          <DocumentoItem tipo="cnh" doc={doc('cnh')} dica="Categoria A, dentro da validade. Foto da frente aberta." />
          <DocumentoItem tipo="curso_motofrete" doc={doc('curso_motofrete')} dica="Certificado do curso especializado exigido por lei." />
          <Apoio>Só a equipe Vrau vê seus documentos.</Apoio>
        </View>) }}</Carrega>
    </Tela>
  )
}
