import {
  EnterOutlined,
  FileOutlined,
  PlusOutlined,
  SearchOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Input, Modal, Typography, type InputRef } from "antd";
import {
  useMemo,
  useRef,
  useState,
  type FC,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router";
import { NAV_LINKS } from "../../config/navigation.tsx";
import { newVoucherPath, VOUCHER_TYPES } from "../../config/voucherTypes.tsx";
import { usePermission } from "../../hooks/usePermission.ts";
import { PATHS } from "../../routes/paths.ts";
import { searchCommands, type Command } from "../../utils/commandSearch.ts";
import "./CommandPalette.scss";

interface PaletteCommand extends Command {
  path: string;
  icon: ReactNode;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

/** ⌘K / Ctrl+K: jump to any page you can open, or start a new voucher. */
const CommandPalette: FC<CommandPaletteProps> = ({ open, onClose }) => {
  const can = usePermission();
  const navigate = useNavigate();
  const inputRef = useRef<InputRef>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const commands = useMemo<PaletteCommand[]>(() => {
    const pages = NAV_LINKS.filter(
      (link) => !link.permission || can(link.permission, link.scope),
    ).map((link) => ({
      id: `page:${link.path}`,
      label: link.label,
      group: link.section?.label ?? "Pages",
      path: link.path,
      icon: link.icon ?? link.section?.icon ?? <FileOutlined />,
    }));
    const create = can("voucher.create")
      ? VOUCHER_TYPES.map((type) => ({
          id: `new:${type.code}`,
          label: `New ${type.name.toLowerCase()}`,
          group: "Create",
          keywords: type.code,
          path: newVoucherPath(type),
          icon: <PlusOutlined />,
        }))
      : [];
    return [
      ...pages,
      ...create,
      {
        id: "profile",
        label: "Your profile",
        group: "Account",
        keywords: "password sessions",
        path: PATHS.profile,
        icon: <UserOutlined />,
      },
    ];
  }, [can]);

  const results = searchCommands(commands, query);
  const current = Math.min(active, Math.max(results.length - 1, 0));

  const close = () => {
    onClose();
    setQuery("");
    setActive(0);
  };

  const run = (command: PaletteCommand | undefined) => {
    if (!command) return;
    close();
    navigate(command.path);
  };

  const move = (step: number) => {
    if (results.length === 0) return;
    const next = (current + step + results.length) % results.length;
    setActive(next);
    listRef.current
      ?.querySelector(`[data-index="${next}"]`)
      ?.scrollIntoView({ block: "nearest" });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      move(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      move(-1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      run(results[current]);
    }
  };

  // A group heading only where the group changes, in result order.
  const headings = results.map((command, index) =>
    index === 0 || results[index - 1]?.group !== command.group
      ? command.group
      : null,
  );

  return (
    <Modal
      open={open}
      onCancel={close}
      footer={null}
      closable={false}
      width={560}
      className="command-palette"
      afterOpenChange={(visible) => visible && inputRef.current?.focus()}
      destroyOnHidden
      styles={{ body: { padding: 0 } }}
      style={{ top: 96 }}
    >
      <div className="command-palette-search">
        <Input
          ref={inputRef}
          variant="borderless"
          size="large"
          prefix={<SearchOutlined className="command-palette-search-icon" />}
          placeholder="Search pages or start something new…"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          aria-label="Search pages and actions"
          aria-controls="command-palette-results"
          aria-activedescendant={
            results[current] ? `command-${results[current].id}` : undefined
          }
        />
        <kbd className="command-palette-kbd">Esc</kbd>
      </div>

      {results.length === 0 ? (
        <div className="command-palette-empty">
          <Typography.Text type="secondary">
            Nothing matches “{query.trim()}”.
          </Typography.Text>
        </div>
      ) : (
        <ul
          ref={listRef}
          id="command-palette-results"
          role="listbox"
          className="command-palette-results"
        >
          {results.map((command, index) => {
            const heading = headings[index];
            return (
              <li key={command.id} role="presentation">
                {heading && (
                  <div className="command-palette-group" role="presentation">
                    {heading}
                  </div>
                )}
                <div
                  id={`command-${command.id}`}
                  role="option"
                  aria-selected={index === current}
                  data-index={index}
                  className={
                    index === current
                      ? "command-palette-item command-palette-item-active"
                      : "command-palette-item"
                  }
                  onMouseMove={() => index !== current && setActive(index)}
                  onClick={() => run(command)}
                >
                  <span className="command-palette-icon" aria-hidden="true">
                    {command.icon}
                  </span>
                  <span className="command-palette-label">{command.label}</span>
                  {index === current && (
                    <EnterOutlined className="command-palette-enter" />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="command-palette-footer">
        <span>
          <kbd className="command-palette-kbd">↑</kbd>
          <kbd className="command-palette-kbd">↓</kbd> to move
        </span>
        <span>
          <kbd className="command-palette-kbd">Enter</kbd> to open
        </span>
      </div>
    </Modal>
  );
};

export default CommandPalette;
