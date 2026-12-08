import { Document, Image, Page, Text, View, renderToBuffer } from '@react-pdf/renderer';
import type { TemplateConfig } from '@/lib/schema';
import type { MatchSheet, MatchSheetRow, MatchSheetStatus } from '@/lib/services/match-sheet';
import { prepareTemplateConfigForPdf } from '@/lib/utils/prepare-template-for-pdf';
import { mergeTemplateWithDefaults } from '@/lib/utils/template';

// ─── Fiche de synthèse client : le PDF (phase 17) ────────────────────────────
// Une page A4 aux couleurs du gabarit de l'organisation (bandeau, logo), comme le
// CV : en bref, puis chaque exigence avec ce que le CV montre et son statut.
// Polices intégrées (Helvetica) : pas de chargement de fonte, pas de réseau.

/** Une couleur par statut, lisible en noir et blanc par son libellé. */
const STATUS_COLOR: Record<MatchSheetStatus, string> = {
  shown: '#1E7B55',
  partly: '#9A6200',
  mentioned: '#9A6200',
  to_confirm: '#3B5BA9',
  not_shown: '#6B7280',
};

/** Pas de césure : celle de la bibliothèque suit des règles anglaises (« Hexag-onale »). */
const noHyphen = (word: string): string[] => [word];

const INK = '#1F2433';
const MUTED = '#6B7280';
const LINE = '#E3E6EC';
const PAGE_PADDING = 36;

/** Helvetica intégrée ne connaît que WinAnsi : les autres caractères (emoji, flèches) sortiraient en blanc. */
function pdfSafe(text: string): string {
  return text
    .replace(/[^\u0000-ÿŒœŠšŸŽž–—‘-„•…‰‹›€™]/g, '')
    .replace(/[ \t\n]{2,}/g, ' ')
    .trim();
}

function Row({ row, last }: { row: MatchSheetRow; last: boolean }): React.JSX.Element {
  return (
    <View
      wrap={false}
      style={{
        flexDirection: 'row',
        gap: 12,
        paddingVertical: 6,
        borderBottomWidth: last ? 0 : 0.75,
        borderBottomColor: LINE,
      }}
    >
      <View style={{ width: '32%' }}>
        <Text hyphenationCallback={noHyphen} style={{ fontFamily: 'Helvetica-Bold', fontSize: 9.5, color: INK, lineHeight: 1.3 }}>{pdfSafe(row.label)}</Text>
        {row.sought ? (
          <Text hyphenationCallback={noHyphen} style={{ fontSize: 8, color: MUTED, lineHeight: 1.35, marginTop: 2 }}>{pdfSafe(row.sought)}</Text>
        ) : null}
      </View>
      <View style={{ flex: 1 }}>
        {row.proof ? (
          <Text hyphenationCallback={noHyphen} style={{ fontSize: 9, color: INK, lineHeight: 1.4 }}>{pdfSafe(row.proof)}</Text>
        ) : (
          <Text hyphenationCallback={noHyphen} style={{ fontSize: 9, color: MUTED, lineHeight: 1.4 }}>Aucun passage du CV sur ce point.</Text>
        )}
        {row.proofSource ? (
          <Text hyphenationCallback={noHyphen} style={{ fontSize: 8, color: MUTED, lineHeight: 1.35, marginTop: 2 }}>{pdfSafe(row.proofSource)}</Text>
        ) : null}
      </View>
      <View style={{ width: 78, flexDirection: 'row', alignItems: 'flex-start', gap: 5 }}>
        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: STATUS_COLOR[row.status], marginTop: 3 }} />
        <Text hyphenationCallback={noHyphen} style={{ fontFamily: 'Helvetica-Bold', fontSize: 9, color: STATUS_COLOR[row.status], lineHeight: 1.3, flex: 1 }}>
          {row.statusLabel}
        </Text>
      </View>
    </View>
  );
}

function Section({ title, rows, accent }: { title: string; rows: MatchSheetRow[]; accent: string }): React.JSX.Element | null {
  if (rows.length === 0) return null;
  return (
    <View style={{ marginTop: 16 }}>
      <Text
        style={{
          fontFamily: 'Helvetica-Bold',
          fontSize: 9,
          color: accent,
          letterSpacing: 0.6,
          paddingBottom: 5,
          borderBottomWidth: 1,
          borderBottomColor: accent,
        }}
      >
        {title.toUpperCase()}
      </Text>
      {rows.map((row, index) => (
        <Row key={`${row.label}-${index}`} row={row} last={index === rows.length - 1} />
      ))}
    </View>
  );
}

function MatchSheetDocument({ sheet, template }: { sheet: MatchSheet; template: TemplateConfig }): React.JSX.Element {
  const { colors, logo, header } = template;
  const company = header.companyName?.trim();
  return (
    <Document title={`Fiche de synthèse : ${sheet.candidateName}, ${sheet.missionTitle}`} author={company || 'Esneo'}>
      <Page size="A4" style={{ paddingTop: 78, paddingBottom: 54, paddingHorizontal: PAGE_PADDING, fontFamily: 'Helvetica', color: INK, backgroundColor: colors.background }}>
        {/* Bandeau repris du CV : la candidature à gauche, le logo à droite. */}
        <View
          fixed
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 54,
            paddingHorizontal: PAGE_PADDING,
            backgroundColor: colors.primary,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Text hyphenationCallback={noHyphen} style={{ fontFamily: 'Helvetica-Bold', fontSize: 10, color: '#FFFFFF' }}>{pdfSafe(sheet.candidateName)}</Text>
          {logo.url ? (
            // eslint-disable-next-line jsx-a11y/alt-text -- composant PDF, sans attribut alt
            <Image src={logo.url} style={{ width: logo.width, height: logo.height, objectFit: 'contain' }} />
          ) : company ? (
            <Text hyphenationCallback={noHyphen} style={{ fontFamily: 'Helvetica-Bold', fontSize: 11, color: '#FFFFFF' }}>{pdfSafe(company)}</Text>
          ) : null}
        </View>

        <Text hyphenationCallback={noHyphen} style={{ fontFamily: 'Helvetica-Bold', fontSize: 17, color: colors.primary }}>Fiche de synthèse</Text>
        <Text hyphenationCallback={noHyphen} style={{ fontSize: 11, color: INK, marginTop: 5 }}>
          {pdfSafe([sheet.missionTitle, sheet.client].filter(Boolean).join(' · '))}
        </Text>
        <Text hyphenationCallback={noHyphen} style={{ fontSize: 9.5, color: MUTED, marginTop: 3 }}>
          {pdfSafe([sheet.candidateName, sheet.candidateHeadline].filter(Boolean).join(' · '))}
        </Text>

        {sheet.summary.length > 0 ? (
          <View style={{ marginTop: 14, padding: 11, borderRadius: 4, borderWidth: 0.75, borderColor: LINE, backgroundColor: '#F7F8FB' }}>
            <Text hyphenationCallback={noHyphen} style={{ fontFamily: 'Helvetica-Bold', fontSize: 9, color: colors.primary, letterSpacing: 0.6, marginBottom: 5 }}>EN BREF</Text>
            {sheet.summary.map((line) => (
              <Text key={line.label} hyphenationCallback={noHyphen} style={{ fontSize: 9.5, color: INK, lineHeight: 1.5 }}>
                <Text hyphenationCallback={noHyphen} style={{ fontFamily: 'Helvetica-Bold' }}>{line.label} : </Text>
                {pdfSafe(line.items.join(' ; '))}.
              </Text>
            ))}
          </View>
        ) : null}

        <Section title="Niveau et impératifs" rows={sheet.requirements} accent={colors.primary} />
        <Section title="Critères de la mission" rows={sheet.criteria} accent={colors.primary} />

        <View
          fixed
          style={{
            position: 'absolute',
            bottom: 22,
            left: PAGE_PADDING,
            right: PAGE_PADDING,
            flexDirection: 'row',
            justifyContent: 'space-between',
            gap: 16,
            borderTopWidth: 0.75,
            borderTopColor: LINE,
            paddingTop: 7,
          }}
        >
          <Text hyphenationCallback={noHyphen} style={{ fontSize: 7.5, color: MUTED, lineHeight: 1.4, flex: 1 }}>
            Les passages entre guillemets sont extraits mot pour mot du CV du candidat. Un critère sans passage n’est pas
            donné pour acquis : il est à confirmer en entretien.
          </Text>
          <Text
            style={{ fontSize: 7.5, color: MUTED, width: 110, textAlign: 'right' }}
            render={({ pageNumber, totalPages }) => `${sheet.date} · ${pageNumber} / ${totalPages}`}
          />
        </View>
      </Page>
    </Document>
  );
}

/** Le PDF de la fiche de synthèse, aux couleurs du gabarit de l'organisation. */
export async function generateMatchSheetPdf(
  sheet: MatchSheet,
  templateConfig?: Partial<TemplateConfig>,
): Promise<Uint8Array> {
  const template = await prepareTemplateConfigForPdf(mergeTemplateWithDefaults(templateConfig));
  return renderToBuffer(<MatchSheetDocument sheet={sheet} template={template} />);
}
