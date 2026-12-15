import { RightOutlined } from "@ant-design/icons";
import { Tooltip, Typography } from "antd";
import type { FC } from "react";
import { Link } from "react-router";
import type { AgeingFigures } from "../../../interface/report.ts";
import { PATHS } from "../../../routes/paths.ts";
import { ageingSegments } from "../../../utils/dashboard.ts";
import { formatAmount } from "../../../utils/money.ts";
import { toSignedMinor } from "../../../utils/voucherMath.ts";
import ChartCard from "./ChartCard.tsx";
import { AGEING_COLORS, AGEING_TEXT } from "./chartTheme.ts";
import "./AgeingPanel.scss";

const BUCKET_INDEX = { "0-30": 0, "31-60": 1, "61-90": 2, "90+": 3 } as const;

// A block prints its share only when "100%" fits inside it with room to spare.
const MIN_LABEL_SHARE = 12;

interface AgeingRowProps {
  title: string;
  /** What a positive balance means, and what a negative one does. */
  owedLabel: string;
  advanceLabel: string;
  figures: AgeingFigures;
  currency: string;
  link: string;
}

const AgeingRow: FC<AgeingRowProps> = ({
  title,
  owedLabel,
  advanceLabel,
  figures,
  currency,
  link,
}) => {
  const segments = ageingSegments(figures.buckets);
  const balance = toSignedMinor(figures.balance) ?? 0n;
  const advance = balance < 0n;
  const shown = advance ? figures.balance.replace(/^-/, "") : figures.balance;

  return (
    <div className="ageing-row">
      <div className="ageing-row-head">
        <div className="ageing-row-heading">
          <Typography.Text type="secondary" className="ageing-row-title">
            {title}
          </Typography.Text>
          <div className="ageing-row-amount">
            <Typography.Text strong className="ageing-row-value">
              {formatAmount(shown)}
            </Typography.Text>
            <Typography.Text type="secondary">{currency}</Typography.Text>
          </div>
          <Typography.Text type="secondary" className="ageing-row-caption">
            {advance ? advanceLabel : owedLabel}
          </Typography.Text>
        </div>
        <Link to={link} className="ageing-row-link">
          Ageing <RightOutlined />
        </Link>
      </div>

      {segments.length === 0 ? (
        <div className="ageing-bar-empty">
          <Typography.Text type="secondary">
            Nothing overdue or open
          </Typography.Text>
        </div>
      ) : (
        <>
          <div
            className="ageing-bar"
            role="list"
            aria-label={`${title} by age`}
          >
            {segments.map((segment) => {
              const index = BUCKET_INDEX[segment.bucket];
              const description = `${segment.label}: ${formatAmount(segment.amount)} ${currency} (${segment.share}%)`;
              return (
                <Tooltip key={segment.bucket} title={description}>
                  <div
                    role="listitem"
                    tabIndex={0}
                    aria-label={description}
                    className="ageing-block"
                    style={{
                      flexGrow: segment.share,
                      background: AGEING_COLORS[index],
                      color: AGEING_TEXT[index],
                    }}
                  >
                    {segment.share >= MIN_LABEL_SHARE && `${segment.share}%`}
                  </div>
                </Tooltip>
              );
            })}
          </div>
          <ul className="ageing-legend">
            {segments.map((segment) => (
              <li key={segment.bucket} className="ageing-legend-item">
                <span
                  className="ageing-legend-swatch"
                  style={{
                    background: AGEING_COLORS[BUCKET_INDEX[segment.bucket]],
                  }}
                  aria-hidden="true"
                />
                <Typography.Text type="secondary">
                  {segment.label}
                </Typography.Text>
                <Typography.Text className="ageing-legend-amount">
                  {formatAmount(segment.amount)}
                </Typography.Text>
              </li>
            ))}
          </ul>
        </>
      )}

      {(toSignedMinor(figures.unapplied) ?? 0n) > 0n && !advance && (
        <Typography.Text type="secondary" className="ageing-row-note">
          After {formatAmount(figures.unapplied)} {currency} of advances
        </Typography.Text>
      )}
    </div>
  );
};

interface AgeingPanelProps {
  receivables: AgeingFigures;
  payables: AgeingFigures;
  currency: string;
  asOfLabel: string;
}

/** What customers owe and what is owed to suppliers, split by age. */
const AgeingPanel: FC<AgeingPanelProps> = ({
  receivables,
  payables,
  currency,
  asOfLabel,
}) => (
  <ChartCard
    title="Receivables and payables"
    subtitle={`Open balances by age, ${asOfLabel}`}
    chart={
      <div className="ageing-panel">
        <AgeingRow
          title="Customers owe you"
          owedLabel="Receivables"
          advanceLabel="Customers have paid in advance"
          figures={receivables}
          currency={currency}
          link={PATHS.partyAgeing}
        />
        <AgeingRow
          title="You owe suppliers"
          owedLabel="Payables"
          advanceLabel="Paid to suppliers in advance"
          figures={payables}
          currency={currency}
          link={`${PATHS.partyAgeing}?party=supplier`}
        />
      </div>
    }
  />
);

export default AgeingPanel;
