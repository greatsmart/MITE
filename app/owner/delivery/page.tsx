import { ActionForm } from '@/components/ActionForm';
import { OwnerTabs } from '@/components/OwnerTabs';
import { requireOwner } from '@/lib/owner';
import { getSettings, getZones } from '@/lib/shop';
import { saveSettings, saveZones } from '../actions';

export default async function OwnerDelivery() {
  await requireOwner('/owner/delivery');
  const [zones, settings] = await Promise.all([getZones(), getSettings()]);
  return (
    <>
      <OwnerTabs />
      <h1>Delivery and store text</h1>
      <div className="narrow">
        <h2 className="sub" style={{ margin: '40px 0 16px' }}>Delivery fees</h2>
        <ActionForm action={saveZones} label="Save delivery fees">
          {zones.map((z) => (
            <fieldset key={z.id} className="panel">
              <legend className="vh">{z.name}</legend>
              <input type="hidden" name="id" value={z.id} />
              <div className="field"><label htmlFor={`name-${z.id}`}>Area</label><input id={`name-${z.id}`} name={`name-${z.id}`} required defaultValue={z.name} /></div>
              <div className="pair">
                <div className="field"><label htmlFor={`fee-${z.id}`}>Fee in naira</label><input id={`fee-${z.id}`} name={`fee-${z.id}`} inputMode="numeric" required defaultValue={z.fee} /></div>
                <div className="field"><label htmlFor={`eta-${z.id}`}>Usual time</label><input id={`eta-${z.id}`} name={`eta-${z.id}`} defaultValue={z.eta} /></div>
              </div>
              <p className="mute">{z.states.join(', ')}</p>
            </fieldset>
          ))}
        </ActionForm>
        <h2 className="sub" style={{ margin: '56px 0 16px' }}>Store text</h2>
        <ActionForm action={saveSettings} label="Save store text">
          <div className="field"><label htmlFor="whatsapp">WhatsApp number that receives orders</label><input id="whatsapp" name="whatsapp" inputMode="tel" required defaultValue={settings.whatsapp} aria-describedby="wa-help" /><small id="wa-help">With the country code, such as 2349126900632.</small></div>
          <div className="field"><label htmlFor="notice">Notice at the top of every page</label><input id="notice" name="notice" maxLength={200} defaultValue={settings.notice} aria-describedby="notice-help" /><small id="notice-help">Leave it empty to hide the bar.</small></div>
          <div className="field"><label htmlFor="payment_note">How payment works</label><textarea id="payment_note" name="payment_note" required defaultValue={settings.payment_note} /></div>
          <div className="field"><label htmlFor="returns_note">Exchanges and returns</label><textarea id="returns_note" name="returns_note" required defaultValue={settings.returns_note} /></div>
        </ActionForm>
      </div>
    </>
  );
}
