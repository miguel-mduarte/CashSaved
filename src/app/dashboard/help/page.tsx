import { LifeBuoy, Mail, MessageCircleQuestion } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const SUPPORT_EMAIL = "suporte@cashsaved.app";

const faqs = [
  {
    question: "Como importo meus extratos?",
    answer:
      "Acesse Importar no menu lateral e envie um arquivo OFX, CSV (Nubank, Inter, PicPay) ou PDF do Mercado Pago. Você revisa as transações e as categorias antes de confirmar.",
  },
  {
    question: "Como funciona a previsão financeira?",
    answer:
      "Em Previsão você cadastra receitas e despesas planejadas (únicas, mensais ou anuais). O CashSaved projeta o saldo dos próximos meses e indica o nível de comprometimento da sua renda.",
  },
  {
    question: "Meus dados estão seguros?",
    answer:
      "Cada usuário só enxerga os próprios dados, protegidos por políticas de acesso no banco. Os arquivos de extrato são processados no seu navegador e não ficam armazenados.",
  },
];

export default function HelpPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <LifeBuoy className="size-5" />
        </div>
        <div>
          <h1 className="text-xl font-semibold">Ajuda e suporte</h1>
          <p className="text-sm text-muted-foreground">
            Tire dúvidas ou fale com a nossa equipe.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="size-4 text-primary" />
            Fale com o suporte
          </CardTitle>
          <CardDescription>
            Respondemos em até 1 dia útil.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="text-sm font-medium text-primary underline underline-offset-4"
          >
            {SUPPORT_EMAIL}
          </a>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageCircleQuestion className="size-4 text-primary" />
            Perguntas frequentes
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          {faqs.map((faq) => (
            <div key={faq.question} className="flex flex-col gap-1">
              <p className="text-sm font-medium">{faq.question}</p>
              <p className="text-sm text-muted-foreground">{faq.answer}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
