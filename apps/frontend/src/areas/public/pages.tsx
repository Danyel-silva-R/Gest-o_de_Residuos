import {
  ArrowDown,
  ArrowLeft,
  CalendarDays,
  ClipboardList,
  Container,
  Info,
  Leaf,
} from 'lucide-react';
import { Link } from 'react-router';
import { PageHeader } from '@/app/layouts/PageFrame';
import { buttonVariants } from '@/shared/ui/primitives/button';
import { CityScene } from './CityScene';

const services = [
  [
    Container,
    'Solicitar contêiner',
    'Peça um contêiner para o descarte de resíduos no seu endereço.',
  ],
  [CalendarDays, 'Consultar cronograma', 'Confira a programação da limpeza urbana no seu bairro.'],
  [
    ClipboardList,
    'Acompanhar solicitações',
    'Consulte o andamento dos seus pedidos em um só lugar.',
  ],
] as const;
const steps = [
  [
    'Acesse o portal',
    'Quando o acesso estiver disponível, entre com sua conta ou faça seu cadastro.',
  ],
  [
    'Escolha o serviço',
    'Identifique seu município e consulte as opções disponíveis para a sua região.',
  ],
  [
    'Acompanhe o atendimento',
    'Depois de enviar um pedido, consulte as atualizações em Minhas solicitações.',
  ],
];

export function Home() {
  return (
    <>
      <section className="hero">
        <div className="site-width hero-grid">
          <div>
            <p className="overline">
              <Leaf aria-hidden="true" />
              Limpeza urbana
            </p>
            <h1>Portal público</h1>
            <p>
              Um só lugar para solicitar contêineres, consultar a limpeza do seu bairro e acompanhar
              o atendimento do município.
            </p>
            <Link to="/#servicos" className={buttonVariants({ size: 'lg' })}>
              Conhecer serviços <ArrowDown aria-hidden="true" />
            </Link>
          </div>
          <CityScene />
        </div>
      </section>
      <section id="servicos" tabIndex={-1} className="site-width home-section">
        <div className="service-heading">
          <h2>Serviços ao cidadão</h2>
          <span>
            <Info aria-hidden="true" />
            Serviços ainda indisponíveis
          </span>
        </div>
        <div className="service-grid">
          {services.map(([Icon, name, copy]) => (
            <article key={name}>
              <Icon aria-hidden="true" className="symbol" />
              <h3>{name}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </section>
      <section id="atendimento" tabIndex={-1} className="steps">
        <div className="site-width home-section">
          <h2>Como funciona</h2>
          <ol>
            {steps.map(([name, copy], index) => (
              <li key={name}>
                <span aria-hidden="true">0{index + 1}</span>
                <div>
                  <h3>{name}</h3>
                  <p>{copy}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}

export function Notice({ title, message }: { title: string; message: string }) {
  return (
    <div className="notice">
      <Info className="symbol" aria-hidden="true" />
      <PageHeader title={title} description={message} />
      <Link className={buttonVariants({ variant: 'outline' })} to="/">
        <ArrowLeft aria-hidden="true" />
        Voltar ao início
      </Link>
    </div>
  );
}
