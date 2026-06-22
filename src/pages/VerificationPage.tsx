import { useEffect, useState } from "react";
import axios from "axios";

interface Validation {
  id: number;
  validationNumber: string;
  purchaseOrderRef: string;
  stockEntryRef: string;
  status: string;
}

export default function VerificationPage() {
  const [validations, setValidations] = useState<Validation[]>([]);

  useEffect(() => {
    loadValidations();
  }, []);

  const loadValidations = async () => {
    try {
      const response = await axios.get<Validation[]>(
        "https://localhost:5001/api/ProcurementValidation/project-manager"
      );

      setValidations(response.data);
    } catch (error) {
      console.error(error);
    }
  };

  const sendToExecution = async (id: number) => {
    try {
      await axios.put(
        `https://localhost:5001/api/ProcurementValidation/${id}/send-to-execution`
      );

      loadValidations();
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">
        Project Manager Verification
      </h1>

      <table className="w-full border-collapse border">
        <thead>
          <tr className="bg-gray-100">
            <th className="border p-3">Validation #</th>
            <th className="border p-3">PO Ref</th>
            <th className="border p-3">Stock Entry</th>
            <th className="border p-3">Status</th>
            <th className="border p-3">Action</th>
          </tr>
        </thead>

        <tbody>
          {validations.map((item) => (
            <tr key={item.id}>
              <td className="border p-3">{item.validationNumber}</td>
              <td className="border p-3">{item.purchaseOrderRef}</td>
              <td className="border p-3">{item.stockEntryRef}</td>
              <td className="border p-3">{item.status}</td>

              <td className="border p-3">
                <button
                  onClick={() => sendToExecution(item.id)}
                  className="bg-blue-600 text-white px-4 py-2 rounded"
                >
                  Send to Execution
                </button>
              </td>
            </tr>
          ))}

          {validations.length === 0 && (
            <tr>
              <td colSpan={5} className="text-center p-6">
                No validations waiting for review.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}