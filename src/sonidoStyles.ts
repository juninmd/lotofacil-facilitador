// Só o CSS dos componentes do Sonido que o app usa, em vez do `styles.css` inteiro
// (≈ 450 kB com os 250 componentes). `base.css` traz tokens, temas e reset; cada
// arquivo de componente já inclui as dependências internas dele.
// Ao usar um componente novo do Sonido, importe o CSS dele aqui — o teste
// `sonidoStyles.test.ts` falha se faltar algum.
// `layers.css` vem antes de tudo: fixa a ordem Tailwind base < Sonido < utilitários.
import './layers.css';
import '@juninmd/sonido/css/base.css';
import '@juninmd/sonido/css/Alert.css';
import '@juninmd/sonido/css/Badge.css';
import '@juninmd/sonido/css/Button.css';
import '@juninmd/sonido/css/Card.css';
import '@juninmd/sonido/css/DataTable.css';
import '@juninmd/sonido/css/EmptyState.css';
import '@juninmd/sonido/css/ProgressBar.css';
import '@juninmd/sonido/css/Slider.css';
import '@juninmd/sonido/css/Spinner.css';
import '@juninmd/sonido/css/StatTile.css';
import '@juninmd/sonido/css/Switch.css';
import '@juninmd/sonido/css/Tabs.css';
import '@juninmd/sonido/css/TextField.css';
